import * as T from 'three'
import { Parts, axis, suitMaterial, type V } from './parts'
import { torso, hood, upperArm, forearm } from './suit'
import { kickCycle } from './motion'
import { thigh, shin, fin } from './legs'
import { equipment } from './rig'

export type Rig='sidemount'|'single'|'twin'|'ccr'
const trim = { sidemount:0x00eddd, single:0xffd318, twin:0xff6729, ccr:0xaedd33 }
const origin:V = [0,0,0]

export function createDiver(rig:Rig) {
  const accent=trim[rig]
  const root=new T.Group()
  root.name='scuba-'+rig
  const material=suitMaterial()
  const body=new Parts()
  torso(body,accent)
  const collar=body.cursor
  hood(body,accent,rig==='ccr')
  body.liftHead(collar)
  equipment(body,rig,accent)
  const suit=body.mesh(material,rig)
  root.add(suit)
  const limbs=[-1,1].map(s=>{
    const femur=thigh(s,accent,rig==='sidemount').mesh(material,'thigh')
    const calf=shin(s,accent).mesh(material,'calf')
    const flex={value:0}
    const blade=fin(accent).mesh(suitMaterial(flex),'fin')
    femur.position.set(.086*s,0,.256)
    calf.position.z=.401
    blade.position.z=.413
    suit.add(femur)
    femur.add(calf)
    calf.add(blade)

    const shoulder=new T.Group()
    shoulder.position.set(.192*s,0,-.202)
    const arm=upperArm(s,accent).mesh(material,'upper arm')
    const hand=forearm(s,accent).mesh(material,'forearm')
    const elbow:V=[.041*s,-.216,-.142]
    arm.quaternion.copy(axis(origin,elbow))
    hand.position.set(...elbow)
    hand.rotation.set(-.207,s*(Math.PI+.444),s*.17,'YXZ')
    shoulder.add(arm,hand)
    suit.add(shoulder)
    return {s,femur,calf,blade,shoulder,flex}
  })
  const cycle=kickCycle(rig==='single')
  function update(time:number,speed:number,forward=speed,yawRate=0) {
    suit.rotation.z=cycle.advance(time,speed,forward,yawRate)
    const breath=Math.sin(time*1.25664)
    suit.position.y=.007*breath
    for(const {s,femur,calf,blade,shoulder,flex} of limbs){
      cycle.pose(s,femur,calf,blade,flex)
      shoulder.rotation.set(.012*breath,s*.006*Math.sin(time*.67),s*.01*breath)
    }
  }
  update(0,0)
  return {root,update,stroke:cycle.stroke}
}
