import * as T from 'three'

const {clamp, smoothstep, lerp}=T.MathUtils
const tau=Math.PI*2

// Directions are measured in the diver's frame, with positive pitch down at
// the knees. Applying the inverse parent rotations keeps the ankles and knees
// connected even as the blades feather independently of the lower legs.
export function kickCycle(single:boolean){
  const stroke={ phase:.205, propulsion:0, flutter:0 }
  const angles=new T.Euler(0,0,0,'YXZ')
  const shin=new T.Quaternion()
  const blade=new T.Quaternion()
  let last=0, phase=.205, effort=0, flutter=0, reverse=0, steering=0

  function advance(time:number,speed:number,forward:number,yawRate:number){
    const dt=Math.max(0,time-last)
    last=time
    steering=lerp(steering,clamp(yawRate/1.4,-1,1),1-Math.exp(-dt*5))
    const drive=smoothstep(speed,.03,.91)
    const power=Math.max(drive,.72*Math.abs(steering))
    const useFlutter=single?smoothstep(forward,0,.15):0
    effort=lerp(effort,power,1-Math.exp(-dt*(power>effort?7:4.6)))
    flutter=lerp(flutter,useFlutter,1-Math.exp(-dt*9))
    reverse=lerp(reverse,smoothstep(-forward,.03,.52),1-Math.exp(-dt*5))

    if(effort<.004) {
      effort=0
      phase=.205
    }else{
      const pace=.305+.276*clamp(speed/1.95,0,1)+.193*flutter
      phase=(phase+dt*pace)%1
    }
    stroke.phase=phase
    stroke.flutter=flutter
    const push=Math.sin(Math.PI*clamp((phase-.386)/.3,0,1))
    const pull=Math.sin(Math.PI*clamp((phase-.18)/.31,0,1))
    stroke.propulsion=effort*lerp(lerp(push*push,pull*pull,reverse),Math.abs(Math.cos(tau*phase)),flutter)
    return .008*Math.sin(time*.82)+.011*flutter*Math.sin(tau*phase)
  }

  function pose(side:number,femur:T.Mesh,calf:T.Mesh,fin:T.Mesh,flex:T.IUniform<number>) {
    const turn=steering*side
    const strength=effort*(1-.39*Math.max(turn,0))
    // Slow recovery, turn the blades out, press the water aft, then coast.
    // Backing up reverses the sweep and delays ankle rotation for the catch.
    const u=phase
    const fold=smoothstep(u,0,.27)-smoothstep(u,.37,.645)
    const fan=smoothstep(u,.13,.395)-smoothstep(u,.397,.691)
    const catchFin=smoothstep(u,.205,.388)-smoothstep(u,.534,.707)
    const close=Math.sin(Math.PI*clamp((u-.386)/.35,0,1))
    const backFold=smoothstep(u,.18,.487)-smoothstep(u,.505,.786)
    const backFan=smoothstep(u,.021,.22)-smoothstep(u,.32,.568)
    const backCatch=smoothstep(u,.03,.168)-smoothstep(u,.389,.524)
    const tuck=lerp(fold,backFold,reverse)
    const spread=lerp(fan,backFan,reverse)
    const bladeRoll=lerp(catchFin,-backCatch,reverse)
    const yaw=lerp(.915*fan,.64*backFan,reverse)
    const a=u*tau+(side<0?Math.PI:0)

    // In trim, shins are nearly upright, feet relaxed and fins level above
    // the bottom. A single tank uses a hip-led flutter, with the lower
    // leg and pointed foot lagging the thigh slightly. Technical rigs keep
    // the same frog pattern as speed increases, with a faster cadence.
    const blend=(rest:number,frog:number,kick:number)=>lerp(rest,lerp(frog,kick,flutter),strength)
    const hip=blend(.115,.025+.178*tuck,.045+.207*Math.sin(a))
    const knee=blend(-1.355,-.23-1.124*tuck,-.149+.207*Math.sin(a-.46))
    const foot=blend(.064,.061+.084*tuck-.18*spread,-.015+.224*Math.sin(a-.92))
    const outward=blend(.152,.068+.138*tuck+.043*spread,.088)
    const heels=blend(.016,.064+.362*spread,.068)
    const toe=blend(.095,.009+yaw,.022)
    const roll=blend(.116,.046+1.023*bladeRoll,.09)
    femur.rotation.set(hip,side*outward,side*.025,'YXZ')
    shin.setFromEuler(angles.set(knee,side*heels,side*.062))
    calf.quaternion.copy(femur.quaternion).invert().multiply(shin)
    blade.setFromEuler(angles.set(foot,side*toe-.065*steering,side*roll))
    fin.quaternion.copy(shin).invert().multiply(blade)
    flex.value=blend(0,.17*spread-.86*close*(1-reverse)+.66*backCatch*reverse,.86*Math.cos(a-1.04))
  }
  return {advance,pose,stroke}
}
