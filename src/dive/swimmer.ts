import type { Rig } from '../diver'

export interface Reef {
  floor(x:number,z:number):number
  ceiling(x:number,z:number):number
}
export type Motion = {forward:number;strafe:number;lift:number;turn:number;tilt:number}
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))

export function startState(){
  return { x:0,y:-6,z:9, dx:0,dy:0,dz:0, yaw:0, pitch:-.13, depth:6, time:0, pressure:200, blocked:false }
}
export type Swimmer=ReturnType<typeof startState>

// Rates are deliberately scaled for a short, recreational simulation.
export function advance(s:Swimmer, input:Motion, ocean:Reef, dt:number, rig:Rig='single', thrust=1) {
  s.time+=dt
  s.yaw+=input.turn
  s.pitch=clamp(s.pitch+input.tilt,-1.37,1.37)
  const cs=Math.cos(s.yaw), sn=Math.sin(s.yaw)
  const {forward,strafe,lift}=input
  const scale=1.95/Math.max(1,Math.hypot(forward,strafe))
  const ahead=forward*scale*Math.cos(s.pitch)*thrust
  const drift=1-Math.exp(-dt*3.5)
  s.dx+=(sn*ahead+cs*strafe*scale-s.dx)*drift
  s.dz+=(-cs*ahead+sn*strafe*scale-s.dz)*drift
  s.dy+=(clamp(lift*1.4+forward*Math.sin(s.pitch)*1.7,-1.6,1.6)-s.dy)*drift
  const x=s.x+s.dx*dt,z=s.z+s.dz*dt
  s.blocked=Math.abs(x)>32||Math.abs(z)>32
  // Resolve each horizontal axis independently to glide along a reef face.
  const clear=(x:number,z:number)=>ocean.floor(x,z)+.54<=s.y+.04 && ocean.ceiling(x,z)-.48>=s.y-.04
  if(clear(x,s.z))s.x=clamp(x,-32,32)
  else s.dx=0
  if(clear(s.x,z))s.z=clamp(z,-32,32)
  else s.dz=0
  const min=ocean.floor(s.x,s.z)+.54,max=ocean.ceiling(s.x,s.z)-.48
  s.y=clamp(s.y+s.dy*dt,min,max)
  if(s.y===min||s.y===max)s.dy=0
  s.depth=Math.max(s.depth,-s.y)
  const effort=Math.hypot(s.dx,s.dy,s.dz)
  // Shared normalized reserve across gear changes. These are game rates only.
  const drain=rig==='ccr'?.077*(1+effort*.13):.125*(1-s.y/10)*(1+effort*.23)*(rig==='single'?1:.58)
  s.pressure=Math.max(0,s.pressure-dt*drain)
}
