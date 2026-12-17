import * as T from 'three'
import { createOcean } from './ocean'
import { createFauna } from './fauna'
import { el, listen, notify } from './ui'
import type { Site } from './sites'
import type { LogEntry } from './storage'
import { breathe } from './audio'
import { advance, startState } from './dive/swimmer'
import { exhalation } from './dive/bubbles'
import { controls } from './dive/controls'
import { instruments, pauseMenu } from './dive/hud'
import { resolution } from './dive/resolution'
import { diveCamera } from './dive/camera'
import { getSetup,saveSetup,rigs,cameras,type Setup } from './dive/preferences'
import { setupMenu,showSetup } from './dive/setup'
import { createDiver } from './diver'
import './dive/style.css'

function releaseMeshes(root:T.Object3D){
  root.traverse(object=>{
    if(object instanceof T.Mesh||object instanceof T.Points) {
      object.geometry.dispose()
      const materials=Array.isArray(object.material)?object.material:[object.material]
      materials.forEach(m=>m.dispose())
      if(object instanceof T.InstancedMesh)object.dispose()
    }
  })
}

function rigMaterials(root:T.Group){
  const materials=new Set<T.Material>()
  root.traverse(item=>{
    if(item instanceof T.Mesh)materials.add(item.material)
  })
  return [...materials]
}

function cycle<K extends string>(list:Record<K,string>,current:K):K {
  const keys=Object.keys(list) as K[]
  return keys[(keys.indexOf(current)+1)%keys.length]
}

interface DiveActions {
  finish:()=>void
  log:(entry:LogEntry)=>void
  audioBtn:()=>string
  fullscreenBtn:()=>string
}

export function mountDive(main:HTMLElement,site:Site,actions:DiveActions) {
  main.className='dive'
  const refresh=instruments(main,site,actions.audioBtn()+actions.fullscreenBtn())
  const canvas=el<HTMLCanvasElement>('canvas.viewport',main)
  const mobile=matchMedia('(pointer: coarse)').matches||Math.min(innerWidth,innerHeight)<600
  const renderer=new T.WebGLRenderer({canvas,antialias:!mobile,alpha:false})
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(65,1,.045,110)
  const ocean=createOcean(scene,site,mobile)
  const fauna=createFauna(scene,site,mobile,ocean.floor)
  const bubbles=exhalation(scene)
  const quality=resolution(mobile)
  const lens=diveCamera(camera,ocean,!matchMedia('(prefers-reduced-motion: reduce)').matches)
  let config=getSetup()
  const observer=()=>config.camera==='observer'
  let diver=createDiver(config.rig)
  let suit=rigMaterials(diver.root)
  scene.add(diver.root)
  showSetup(main,config)
  let s=startState()
  let frame=0,prev=0,paused=false,closed=false,lastUI=-1
  const life=new AbortController()
  const {signal}=life
  function configure(next:Setup){
    if(closed)return
    if(next.rig!==config.rig){
      scene.remove(diver.root)
      releaseMeshes(diver.root)
      diver=createDiver(next.rig)
      suit=rigMaterials(diver.root)
      scene.add(diver.root)
    }
    if(next.camera!==config.camera){
      input.resetLook()
    }
    config=next
    showSetup(main,config)
    saveSetup(config)
    lastUI=-1
  }
  function switchCamera(){
    if(!paused)configure({...config,camera:cycle(cameras,config.camera)})
  }
  const input=controls(main,canvas,signal,code=>{
    if(code==='Escape')pause('pause')
    if(code==='KeyP')input.toggle()
    if(code==='KeyC')photo()
    if(code==='KeyV')switchCamera()
    if(code==='KeyG')configure({...config,rig:cycle(rigs,config.rig)})
    if(code==='KeyR')lens.reframe()
  },observer)

  function paint(){
    const t=s.time
    lens.position(s,config.camera,diver.root)
    const forward=s.dx*Math.sin(s.yaw)-s.dz*Math.cos(s.yaw)
    // Animate even when only the diver's shadow is seen in first person.
    diver.update(t,Math.hypot(s.dx,s.dz),forward,lens.turnRate)
    for(const material of suit)material.opacity=lens.opacity
    ocean.update(t,camera,diver.root)
    fauna.update(t,camera,diver.root.position)
    bubbles(t,diver.root,config.rig==='ccr')
    renderer.render(scene,camera)
    if(t-lastUI>=.08){
      refresh(s)
      lastUI=t
      breathe(config.rig==='ccr'?null:t)
    }
  }
  function resize(){
    const w=main.clientWidth, h=main.clientHeight
    if(!(w&&h))return
    const scale=quality.ratio(w,h,devicePixelRatio)
    if(canvas.width===Math.floor(w*scale)&&canvas.height===Math.floor(h*scale)&&camera.aspect===w/h)return
    camera.aspect=w/h
    camera.fov=camera.aspect<.9?76:65
    camera.updateProjectionMatrix()
    renderer.setDrawingBufferSize(w,h,scale)
    if(paused||prev===0)paint()
  }
  const size=new ResizeObserver(resize)
  size.observe(main)
  resize()

  let stuck=0
  function step(now:number) {
    if(paused||closed)return
    const dt=prev?Math.min(.12,(now-prev)/1000):0
    if(prev&&quality.observe(now-prev))resize()
    prev=now
    const movement=input.read(dt)
    if(observer()){
      lens.orbit(movement.turn,movement.tilt,movement.zoom)
      movement.turn=movement.tilt=0
    }
    const parts=Math.max(1,Math.ceil(dt*60))
    movement.turn/=parts
    movement.tilt/=parts
    // The swimmer gains speed on the power stroke, then coasts. Subtract the
    // cycle mean so changing rigs doesn't increase average cruising speed.
    const {propulsion,flutter}=diver.stroke
    const thrust=1+(.43-.29*flutter)*(propulsion-(.15+.487*flutter))
    for(let i=0;i<parts;i++)advance(s,movement,ocean,dt/parts,config.rig,thrust)
    stuck=input.cruise&&Math.hypot(s.dx,s.dy,s.dz)<.06?stuck+dt:0
    if(input.cruise && (s.blocked||stuck>.75)){
      input.reset()
      notify('巡游已停止，请转向或上浮')
    }
    paint()
    if(s.pressure<=0)pause('depleted')
    else frame=requestAnimationFrame(step)
  }
  function resume(){
    if(closed)return
    paused=false
    prev=0
    quality.reset()
    frame=requestAnimationFrame(step)
  }
  function pause(reason:string) {
    if(paused||closed)return
    paused=true
    cancelAnimationFrame(frame)
    const cruising=input.cruise
    input.reset()
    breathe(null)
    if(reason==='setup'){
      setupMenu(config,next=>{
        if(closed)return
        if(next!==config)configure(next)
        if(cruising)input.toggle()
        resume()
      })
      return
    }
    pauseMenu(s,site,reason,resume,()=>{
      if(!closed)actions.finish()
    },()=>{
      s={...startState(),time:s.time,depth:s.depth,pressure:s.pressure}
      lens.reset()
      lastUI=-1
    })
  }
  function photo(){
    paint()
    canvas.toBlob(blob=>{
      if (!blob){ notify('照片保存失败');return }
      const a=document.createElement('a')
      a.download=`idiving-${site.id}-${Date.now()}.jpg`
      a.href=URL.createObjectURL(blob)
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),10000)
    },'image/jpeg',.94)
  }
  listen(main,act=>{
    if(act==='auto') input.toggle()
    if(act==='photo')photo()
    if(act==='center')lens.reframe()
    if(act==='switch')switchCamera()
    if(['pause','exit','help','setup'].includes(act))pause(act)
  })
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause('pause')},{signal})
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause('pause')},{signal})
  resume()
  return ()=>{
    closed=true
    life.abort()
    size.disconnect()
    cancelAnimationFrame(frame)
    breathe(null)
    actions.log({id:site.id,seconds:Math.floor(s.time),depth:Math.round(s.depth*10)/10,date:Date.now(),rig:config.rig})
    releaseMeshes(scene)
    scene.userData.water.waves.value.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
  }
}
