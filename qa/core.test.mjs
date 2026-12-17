import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import {sites} from '../src/sites.ts'
import {advance, startState} from '../src/dive/swimmer.ts'
import {existsSync} from 'node:fs'

test('300 distinct dive destinations with regional coordinates, labels and simulated parameters',()=>{
  assert.equal(sites.length,300)
  assert.equal(new Set(sites.map(s=>s.id)).size,300)
  assert.equal(new Set(sites.map(s=>s.code)).size,10)
  assert.equal(sites[0].id,'manta-point')
  assert.equal(sites[49].id,'pulau-hantu')
  for(const key of ['name','en','description']) assert.equal(new Set(sites.map(s=>s[key])).size,300)
  assert.equal(new Set(sites.map(s=>s.lat+','+s.lon)).size,300)
  assert.equal(new Set(sites.map(s=>s.kind)).size,8)
  for(const site of sites) {
    assert.match(site.id,/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    assert.ok(site.lat>=-12 && site.lat<=24 && site.lon>=92 && site.lon<=142)
    assert.ok(site.depth>=12 && site.depth<=40 && site.temp>0 && site.visibility>0)
    assert.ok(site.name && site.en && site.description && site.wildlife.length)
    assert.ok(existsSync('public/images/'+site.kind+'.webp'))
  }
})
const reef={floor:()=>-14,ceiling:()=>0}
const swim=(s,seconds,input,world=reef)=>{
  for(let frame=0;frame<seconds*60;frame++)advance(s,{turn:0,tilt:0,forward:0,lift:0,strafe:0,...input},world,1/60)
}
test('depth bounds, ceiling and simulated air',()=>{
  const s=startState()
  swim(s,20,{lift:-1})
  assert.equal(s.y,-13.46)
  swim(s,20,{lift:1},{...reef,ceiling:()=>-3})
  assert.equal(s.y,-3.48)
  swim(s,4,{lift:1})
  assert.equal(s.y,-.48)
  assert.equal(s.depth,13.46)
  assert.ok(s.pressure<200)
  swim(s,1800,{})
  assert.equal(s.pressure,0)
})
test('reef collision and compass-relative movement',()=>{
  const s=startState()
  swim(s,6,{forward:1},{...reef,floor:(x,z)=>z<=4?-3:-14})
  assert.ok(s.z>4&&s.z<4.05)
  s.yaw=Math.PI/2
  swim(s,30,{forward:1})
  assert.equal(s.x,32)
  assert.equal(s.blocked,true)
  swim(s,3,{forward:-1})
  assert.ok(s.x<31&&!s.blocked)
})
test('air falls faster at depth and while moving',()=>{
  const a=startState(),b=startState(),c=startState()
  b.y=-12
  swim(a,5,{})
  swim(b,5,{})
  swim(c,5,{strafe:1})
  assert.ok(a.pressure>b.pressure&&a.pressure>c.pressure)
})

import {resolution} from '../src/dive/resolution.ts'
import {diveCamera} from '../src/dive/camera.ts'
import {Group, PerspectiveCamera} from 'three'

test('mobile resolution responds to sustained frame pressure and recovers gradually',()=>{
  const quality=resolution(true)
  const scale=()=>quality.ratio(390,844,3)
  const initial=scale()
  for(let i=0;i<20;i++)quality.observe(33.3)
  assert.equal(scale(),initial)
  for(let i=0;i<24;i++)quality.observe(33.3)
  assert.ok(scale()<initial)
  for(let i=0;i<350;i++)quality.observe(16.7)
  assert.equal(scale(),initial)
  for(let i=0;i<360;i++)quality.observe(200)
  assert.equal(scale(),initial)
})

test('orbit and zoom are independent of course, and all modes stay in the water',()=>{
  const camera=new PerspectiveCamera(76,.47,.045,110)
  const body=new Group()
  const lens=diveCamera(camera,reef)
  const s=startState()
  const snapshot={...s}
  lens.position(s,'observer',body)
  const initial=camera.position.clone()
  lens.orbit(1,.2,.75)
  lens.position(s,'observer',body)
  assert.ok(initial.distanceTo(camera.position)>1)
  assert.ok(camera.position.distanceTo(body.position)<initial.distanceTo(body.position))
  assert.deepEqual(s,snapshot)
  lens.center()
  lens.position(s,'observer',body)
  assert.ok(initial.distanceTo(camera.position)<.001)
  for(const y of [-.48,-6,-13.46])for(const mode of ['follow','observer','first']){
    s.y=y
    lens.position(s,mode,body)
    assert.ok(camera.position.y<0&&camera.position.y>reef.floor())
    assert.equal(body.visible,mode!=='first')
  }
})

test('changing gear preserves elapsed time and reserve, with distinct simulated usage',()=>{
  const s=startState()
  const atRest={turn:0,tilt:0,forward:0,lift:0,strafe:0}
  const drain=rig=>{
    const before=s.pressure
    advance(s,atRest,reef,1,rig)
    return before-s.pressure
  }
  const single=drain('single'), twin=drain('twin'), side=drain('sidemount'), ccr=drain('ccr')
  assert.ok(single>twin&&twin===side&&ccr>0&&ccr<twin)
  assert.equal(s.time,4)
})

test('POV to observer pans smoothly across frame rates, including interrupted camera moves',()=>{
  for(const aspect of [.47,1.8])for(const hz of [30,60,120]){
    const s=startState(),body=new Group(),camera=new PerspectiveCamera(65,aspect,.045,110)
    const lens=diveCamera(camera,reef,true)
    lens.position(s,'first',body)
    for(const [mode,seconds] of [['observer',.5],['first',.5],['follow',.15],['observer',.5]]){
      for(let i=0;i<Math.ceil(seconds*hz);i++){
        const before=camera.quaternion.clone()
        s.time+=1/hz
        lens.position(s,mode,body)
        assert.ok(before.angleTo(camera.quaternion)*hz<13,mode+' camera turn exceeded 13 rad/s')
        assert.ok(camera.position.y>reef.floor()&&camera.position.y<reef.ceiling())
      }
      if(seconds>.4)assert.equal(body.visible,mode!=='first')
    }
  }
})
