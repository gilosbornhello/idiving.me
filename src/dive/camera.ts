import * as T from 'three'
import type { Reef, Swimmer } from './swimmer'
import type { CameraMode } from './preferences'

const {clamp,lerp,smoothstep,damp}=T.MathUtils
const shortest=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))

// Camera motion lives in the diver's moving frame. A switch can be interrupted
// at any point without resetting the swimmer or allocating another GL surface.
export function diveCamera(camera:T.PerspectiveCamera,reef:Reef,animated=false){
  const origin=new T.Vector3(), offset=new T.Vector3(), target=new T.Vector3()
  const startArc=new T.Spherical(), arc=new T.Spherical(), startAim=new T.Quaternion()
  const centerRay=new T.Vector3(), previous=new T.Vector3()
  const upright=T.Object3D.DEFAULT_UP
  let angle=0, elevation=0, zoom=1, zoomTarget=1
  let facing=0, lastYaw=0, pitch=0, bank=0, turnRate=0
  let mode:CameraMode|undefined, last=-1, start=-1, duration=0
  let opacity=0, clearance=Infinity

  function center(){
    angle=2.02
    elevation=.29
    zoomTarget=1
    if(!animated)zoom=1
  }
  center()
  function reset(){
    mode=undefined
    last=-1
    turnRate=bank=pitch=0
    clearance=Infinity
    zoom=1
    center()
  }
  function orbit(dx:number,dy:number,scale:number){
    angle+=dx
    elevation=clamp(elevation-dy,-1.28,1.32)
    zoomTarget=clamp(zoomTarget*scale,.52,1.68)
  }
  function reframe(){
    center()
    mode=undefined
  }

  // The boom retracts immediately at a wall and extends progressively once
  // clear. Follow the waterline rather than crossing it on a shallow dive.
  function place(dt:number){
    const reach=offset.length(),steps=Math.ceil(reach/.2)
    camera.position.copy(origin)
    let blocked=false
    for(let i=1;i<=steps;i++){
      const u=i/steps
      const x=origin.x+offset.x*u,z=origin.z+offset.z*u
      const y=origin.y+offset.y*u
      const lo=reef.floor(x,z)+.18,hi=reef.ceiling(x,z)-.18
      if(lo>hi||lo>camera.position.y+.31||hi<camera.position.y-.31){
        blocked=true
        break
      }
      camera.position.set(x,clamp(y,lo,hi),z)
    }
    const length=camera.position.distanceTo(origin)
    if(blocked)clearance=Math.min(clearance,length)
    if(animated&&clearance<length&&length>.001){
      clearance=damp(clearance,length,8,dt)
      camera.position.lerpVectors(origin,camera.position,clearance/length)
      const {x,y,z}=camera.position
      camera.position.y=clamp(y,reef.floor(x,z)+.15,reef.ceiling(x,z)-.15)
    }
    if(!blocked&&clearance>=length-.005)clearance=Infinity
  }

  function position(s:Swimmer,next:CameraMode,body:T.Group){
    const dt=last<0?0:clamp(s.time-last,0,.12)
    const firstFrame=last<0
    if(firstFrame)facing=lastYaw=s.yaw
    last=s.time
    const speed=Math.hypot(s.dx,s.dy,s.dz)
    const sideways=s.dx*Math.cos(s.yaw)+s.dz*Math.sin(s.yaw)
    const forward=s.dx*Math.sin(s.yaw)-s.dz*Math.cos(s.yaw)
    if(dt>0){
      turnRate=damp(turnRate,clamp((s.yaw-lastYaw)/dt,-3,3),9,dt)
      facing+=clamp(s.yaw-facing,-.52,.52)*(1-Math.exp(-12*dt))
      facing=s.yaw+clamp(facing-s.yaw,-.36,.36)
    }
    lastYaw=s.yaw
    // Looking around or changing buoyancy alone should not tip the whole rig.
    const underway=smoothstep(Math.abs(forward),.05,.95)
    const slope=clamp(s.pitch*.34+.23*s.dy*Math.sign(forward),-.76,.76)*underway
    const headroom=reef.ceiling(s.x,s.z)-s.y
    const trim=clamp(slope,Math.max(-.76,(.46-headroom)*.75),Math.min(.76,(s.y-reef.floor(s.x,s.z)-.34)*.68))
    pitch=damp(pitch,trim,5.2,dt)
    bank=damp(bank,clamp(-.052*sideways-.053*turnRate,-.17,.17),6.6,dt)
    const breath=Math.sin(s.time*Math.PI*.4)
    origin.set(s.x,s.y+.019*breath,s.z)
    body.position.copy(origin)
    body.rotation.set(pitch+.007*breath,-facing,bank,'YXZ')
    zoom=animated?damp(zoom,zoomTarget,19,dt):zoomTarget

    if(next!==mode){
      start=s.time
      duration=!animated||firstFrame?0:next==='first'||mode==='first'?.34:.46
      startArc.setFromVector3(previous)
      startAim.copy(camera.quaternion)
      mode=next
    }
    const progress=duration?smoothstep(s.time-start,0,duration):1
    if(mode==='observer'){
      const radius=Math.max(2.54,2.12/camera.aspect)*zoom
      const a=angle-facing
      offset.set(Math.sin(a)*Math.cos(elevation),Math.sin(elevation),Math.cos(a)*Math.cos(elevation)).multiplyScalar(radius)
      target.set(0,.055,.36).applyQuaternion(body.quaternion)
      offset.add(target)
    }else if(mode==='follow'){
      const a=clamp(.42-s.pitch*.72,-.79,1.39)
      const radius=(camera.aspect<.8?3.66:3.44)+.08*speed
      offset.set(camera.aspect<.8?.055:.39,Math.sin(a)*radius,Math.cos(a)*radius).applyAxisAngle(upright,-s.yaw)
      target.set(.02,.24+.028*speed,-.56).applyAxisAngle(upright,-s.yaw)
    }else{
      offset.set(0,0,0)
      target.set(0,0,0)
    }

    if(progress<1){
      // A spherical path keeps the orbit clear of the head and cylinders.
      arc.setFromVector3(offset)
      if(startArc.radius<.001){
        startArc.phi=arc.phi
        startArc.theta=arc.theta
      }
      if(arc.radius<.001){
        arc.phi=startArc.phi
        arc.theta=startArc.theta
      }
      arc.theta=startArc.theta+shortest(arc.theta-startArc.theta)*progress
      arc.phi=lerp(startArc.phi,arc.phi,progress)
      arc.radius=lerp(startArc.radius,arc.radius,progress)
      offset.setFromSpherical(arc)
    }
    place(dt)
    previous.subVectors(camera.position,origin)
    const range=previous.length()
    // Fade the suit before the lens reaches the tank, including in tight caves.
    const side=mode==='observer'?smoothstep(progress,.45,1):0
    opacity=smoothstep(range,1.47-.52*side,2.18-.9*side)
    body.visible=opacity>.002
    if(mode==='first'||range<.001){
      camera.rotation.set(s.pitch+.002*breath,-s.yaw,.004*Math.sin(s.time*.7),'YXZ')
      if(progress<1)camera.quaternion.slerp(startAim,1-progress)
    }else{
      // Leaving POV, scale the look target along with the boom. Switching
      // targets at a fixed distance caused a sharp pan on landscape phones.
      const closeStart=startArc.radius<1
      centerRay.copy(target).multiplyScalar(closeStart?progress:1).add(origin)
      camera.lookAt(centerRay)
      if(progress<1){
        const mix=closeStart?progress:smoothstep(progress,0,.22)
        camera.quaternion.slerp(startAim,1-mix)
      }
    }
    return speed
  }
  return {position,orbit,center,reframe,reset,get turnRate(){return turnRate},get opacity(){return opacity}}
}
