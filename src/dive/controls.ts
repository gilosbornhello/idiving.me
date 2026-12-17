import {el} from '../ui'
import type {Motion} from './swimmer'

type Contact={x:number;y:number}
export function controls(root:HTMLElement,canvas:HTMLCanvasElement,signal:AbortSignal, shortcut:(code:string)=>void,observer:()=>boolean) {
  const keys=new Set<string>()
  const held=(...codes:string[])=>Number(codes.some(k=>keys.has(k)))
  const joystick=el('.stick',root), knob=el('.knob',root), cruiseButton=el('.cruise',root)
  const contacts=new Map<number,Contact>()
  const depthControls=new Map<number,HTMLButtonElement>()
  let stickId=-1, axisX=0,axisY=0, turn=0,tilt=0, zoom=1
  let centerX=0,centerY=0,radius=0,sensitivity=0
  let cruise=false
  function auto(on:boolean) {
    if(on===cruise)return
    cruise=on
    cruiseButton.setAttribute('aria-pressed',String(on))
    el('span',cruiseButton).textContent=on?'停止巡游':'自动巡游'
  }
  function releaseStick(){
    axisX=axisY=0
    stickId=-1
    knob.style.transform=''
    joystick.classList.remove('steering')
  }
  function release(e:PointerEvent){
    if(e.pointerId===stickId)releaseStick()
    contacts.delete(e.pointerId)
    const btn=depthControls.get(e.pointerId)
    if(btn){
      depthControls.delete(e.pointerId)
      if(!Array.from(depthControls.values()).includes(btn)){
        btn.classList.remove('held')
        keys.delete(btn.dataset.move!)
      }
    }
  }
  function resetLook(){
    contacts.clear()
    tilt=turn=0
    zoom=1
  }
  function reset(){
    releaseStick()
    resetLook()
    for(const btn of depthControls.values())btn.classList.remove('held')
    depthControls.clear()
    keys.clear()
    auto(false)
  }
  // Cache the stick origin once per press. A small neutral zone rejects thumb drift.
  function position(e:PointerEvent) {
    if(stickId!==e.pointerId)return
    const dx=e.clientX-centerX,dy=e.clientY-centerY
    const length=Math.hypot(dx,dy)
    const travel=Math.min(1,Math.max(0,(length/radius-.095)/.905))
    const power=travel*(.66+.34*travel)
    axisX=power*dx/(length||1)
    axisY=-power*dy/(length||1)
    knob.style.transform='translate3d('+axisX*radius+'px,'+(-axisY*radius)+'px,0)'
  }
  joystick.onpointerdown=e=>{
    if(stickId>=0||e.button!==0)return
    e.preventDefault()
    const b=joystick.getBoundingClientRect()
    centerX=b.left+b.width/2
    centerY=b.top+b.height/2
    radius=b.width*.3
    joystick.setPointerCapture(e.pointerId)
    stickId=e.pointerId
    joystick.classList.add('steering')
    auto(false)
    position(e)
  }
  joystick.onpointermove=position
  // Secondary fingers do not reliably synthesize click while the stick is held.
  // Handle taps on release, and ignore only the corresponding synthetic click.
  const switcher=el('button[data-act=switch]',root)
  let tapping=-1,lastTouch=-Infinity
  switcher.onpointerdown=e=>{
    if(e.pointerType!=='touch'||tapping!==-1)return
    tapping=e.pointerId
    switcher.setPointerCapture(tapping)
  }
  switcher.onpointerup=e=>{
    if(tapping!==e.pointerId)return
    tapping=-1
    lastTouch=performance.now()
    const b=switcher.getBoundingClientRect()
    if(e.clientX>=b.left-6&&e.clientX<=b.right+6&&e.clientY>=b.top-6&&e.clientY<=b.bottom+6)shortcut('KeyV')
  }
  switcher.onlostpointercapture=e=>{if(e.pointerId===tapping)tapping=-1}
  switcher.onclick=e=>{
    if(e.detail>0&&performance.now()-lastTouch<650)e.stopPropagation()
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0||contacts.size>=(observer()?2:1))return
    canvas.setPointerCapture(e.pointerId)
    contacts.set(e.pointerId,{x:e.clientX,y:e.clientY})
    const span=Math.max(360,Math.min(canvas.clientWidth,canvas.clientHeight))
    sensitivity=(observer()?3.8:e.pointerType==='touch'?2.25:2.6)/span
  }
  canvas.onpointermove=e=>{
    const p=contacts.get(e.pointerId)
    if(!p)return
    if(contacts.size===2){
      const [a,b]=contacts.values(),other=p===a?b:a
      const distance=(x:number,y:number)=>Math.max(24,Math.hypot(other.x-x,other.y-y))
      zoom*=distance(p.x,p.y)/distance(e.clientX,e.clientY)
    }else{
      turn+=(e.clientX-p.x)*sensitivity
      tilt-=(e.clientY-p.y)*sensitivity
    }
    p.x=e.clientX
    p.y=e.clientY
  }
  canvas.onwheel=e=>{
    if(!observer())return
    e.preventDefault()
    zoom*=Math.exp(Math.max(-.32,Math.min(.32,e.deltaY*.0015)))
  }
  for(const btn of root.querySelectorAll<HTMLButtonElement>('[data-move]')){
    btn.onpointerdown=e=>{
      e.preventDefault()
      btn.setPointerCapture(e.pointerId)
      depthControls.set(e.pointerId,btn)
      btn.classList.add('held')
      keys.add(btn.dataset.move!)
    }
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'] as const)
    root.addEventListener(type,release,{signal})
  root.oncontextmenu=e=>e.preventDefault()
  const movement=['KeyW','KeyS','KeyA','KeyD','KeyQ','KeyE','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','ShiftLeft','ShiftRight','PageUp','PageDown','Equal','Minus']
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]'))return
    if(movement.includes(e.code)){
      if(e.code==='Space'&&e.target instanceof HTMLButtonElement)return
      e.preventDefault()
      keys.add(e.code)
      if(['KeyW','KeyS','ArrowUp','ArrowDown'].includes(e.code))auto(false)
    }else if(!e.repeat){
      if(e.code==='Escape')e.preventDefault()
      shortcut(e.code)
    }
  },{signal})
  window.addEventListener('keyup',e=>keys.delete(e.code),{signal})
  window.addEventListener('blur',reset,{signal})
  window.addEventListener('orientationchange',reset,{signal})
  function read(dt:number):Motion & {zoom:number}{
    // Settle noisy drag deltas across adjacent frames without losing the total angle.
    const blend=1-Math.exp(-Math.max(.008,dt)*52)
    const input={
      forward:cruise?.7:axisY+held('KeyW','ArrowUp')-held('KeyS','ArrowDown'),
      strafe:axisX+held('KeyD')-held('KeyA'),
      lift:held('Space','KeyQ','rise')-held('ShiftLeft','ShiftRight','KeyE','sink'),
      turn:turn*blend+dt*1.4*(held('ArrowRight')-held('ArrowLeft')),
      tilt:tilt*blend+dt*(held('PageUp')-held('PageDown')),
      zoom:zoom*Math.exp(dt*(held('Minus')-held('Equal')))
    }
    turn*=1-blend
    tilt*=1-blend
    zoom=1
    return input
  }
  return {read,reset,resetLook,toggle:()=>auto(!cruise),get cruise(){return cruise}}
}
