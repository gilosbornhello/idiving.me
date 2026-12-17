import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Object3D, Vector3, MathUtils} from 'three'
import {kickCycle} from '../src/diver/motion.ts'

// Read the composed joint directions in the torso frame, independent of camera roll.
function swimmer(single) {
  const cycle=kickCycle(single)
  const thigh=new Object3D(), shin=new Object3D(), fin=new Object3D()
  thigh.add(shin)
  shin.add(fin)
  const direction=part=>part.getWorldDirection(new Vector3())
  function leg(side){
    cycle.pose(side,thigh,shin,fin,{value:0})
    const a=direction(thigh), b=direction(shin), c=direction(fin)
    return {
      hip:-a.y, calf:-b.y, foot:-c.y, spread:c.x,
      knee:MathUtils.radToDeg(a.angleTo(b)), height:.401*a.y+.413*b.y
    }
  }
  let frame=0
  return (forward,turn=0)=>{
    cycle.advance(++frame/60,Math.abs(forward),forward,turn)
    return {...cycle.stroke,left:leg(-1),right:leg(1)}
  }
}

function steady(single,speed) {
  const step=swimmer(single)
  return Array.from({length:360},()=>step(speed)).slice(180)
}

test('stopping settles into a quiet hover with bent knees and level, elevated fins',()=>{
  for(const single of [true,false]){
    const step=swimmer(single)
    for(let i=0;i<120;i++)step(1.365)
    for(let i=0;i<120;i++)step(0)
    const rest=step(0)
    assert.ok(rest.right.knee>75 && rest.right.knee<100)
    assert.ok(rest.right.height>.3 && Math.abs(rest.right.foot)<.15)
    for(let i=0;i<120;i++){
      const {left,right,propulsion}=step(0)
      assert.equal(propulsion,0)
      assert.deepEqual(left,rest.left)
      assert.deepEqual(right,rest.right)
    }
  }
})

for(const speed of [1.365,1.95]){
  test('single tank at '+speed+' m/s alternates from the hips with slightly flexed knees',()=>{
    const frames=steady(true,speed)
    const peak=joint=>frames.reduce((a,b)=>a.right[joint]>b.right[joint]?a:b)
    const hip=peak('hip'), calf=peak('calf'), foot=peak('foot')
    assert.ok(hip.right.hip>.18 && hip.left.hip<-.1)
    assert.ok(hip.phase<calf.phase && calf.phase<foot.phase && foot.phase-hip.phase<.25)
    for(const {left,right} of frames){
      assert.ok(Math.abs(left.hip+right.hip)<.12)
      assert.ok(right.knee>2 && right.knee<23)
    }
  })

  test('technical rigs at '+speed+' m/s sweep together, push and glide',()=>{
    const frames=steady(false,speed)
    const open=frames.find(f=>f.right.spread>.7 && f.right.knee>80)
    const push=frames.find(f=>f.propulsion>.95)
    const glide=frames.filter(f=>f.phase>.75 && f.phase<.96)
    assert.ok(open && push && glide.length>15)
    assert.ok(open.phase<push.phase && push.right.spread<open.right.spread)
    for(const {left,right,flutter} of frames){
      assert.equal(flutter,0)
      assert.ok(Math.abs(left.knee-right.knee)<.01 && Math.abs(left.spread+right.spread)<.001)
    }
    for(const {right,propulsion} of glide)
      assert.ok(right.knee<25 && Math.abs(right.spread)<.07 && propulsion<.01)
  })
}

test('turning biases the legs smoothly and a back kick pulls during knee flexion',()=>{
  const step=swimmer(false)
  let prev=step(0), asymmetric=false, pull=false
  for(let i=0;i<360;i++){
    const frame=step(i<120?1.3:-1.3,i<120?1.4:0)
    for(const side of ['left','right']){
      assert.ok(Math.abs(frame[side].knee-prev[side].knee)<10)
      assert.ok(Math.abs(frame[side].spread-prev[side].spread)<.12)
    }
    if(i<120 && Math.abs(frame.left.knee-frame.right.knee)>10)asymmetric=true
    if(i>240 && frame.propulsion>.95 && frame.right.knee>prev.right.knee)pull=true
    prev=frame
  }
  assert.ok(asymmetric && pull)
})
