import * as T from 'three'
import {createOcean} from '../src/ocean/index.ts'
import {createFauna} from '../src/fauna/index.ts'
import {createDiver} from '../src/diver/index.ts'
import {diveCamera} from '../src/dive/camera.ts'
import {startState} from '../src/dive/swimmer.ts'
const renderer=new T.WebGLRenderer()
const camera=new T.PerspectiveCamera(76,390/844,.045,110)
const rigs=['single','sidemount','twin','ccr'].map(rig=>createDiver(rig))
export function inspectSite({site,index,mobile}){
  const scene=new T.Scene()
  const reef=createOcean(scene,site,mobile)
  const fish=createFauna(scene,site,mobile,reef.floor)
  const diver=rigs[index%4]
  const lens=diveCamera(camera,reef)
  const state=startState()
  if(reef.floor(0,9)>-6.54)throw Error(site.id+' invalid entry')
  for(let x=-32;x<=32;x+=2)for(let z=-32;z<=32;z+=2){
    const lo=reef.floor(x,z),hi=reef.ceiling(x,z)
    if(!(lo+1<hi&&hi<=0&&lo>=-site.depth-.01))throw Error(site.id+' invalid terrain')
  }
  scene.add(diver.root)
  camera.aspect=mobile?390/844:16/9
  camera.fov=mobile?76:65
  camera.updateProjectionMatrix()
  renderer.setSize(mobile?150:288,mobile?325:162,false)
  state.time=1.3
  diver.update(state.time,1.1)
  const mode=mobile?'follow':'observer'
  lens.position(state,mode,diver.root)
  if(!diver.root.visible)throw Error(site.id+' hidden diver in '+mode)
  reef.update(state.time,camera,diver.root)
  fish.update(state.time,camera,diver.root.position)
  renderer.render(scene,camera)
  const gl=renderer.getContext()
  if(gl.getError()!==gl.NO_ERROR||renderer.info.render.triangles<20000)throw Error(site.id+' rendering failed')
  scene.remove(diver.root)
  for(const ob of scene.children){
    ob.geometry?.dispose()
    ob.material?.dispose()
    if(ob.isInstancedMesh)ob.dispose()
  }
  scene.userData.water.waves.value.dispose()
}
