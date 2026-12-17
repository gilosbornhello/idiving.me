import * as T from 'three'
import type { Site } from '../sites'
import { seedFrom } from '../ocean/geometry'
import { fish, shark, type Fish, type Shark } from './fish'
import { mola } from './mola'
import { manta } from './manta'
import { turtle } from './turtle'
import { swimmer } from './swim'
import { tau, smooth } from './model'

type Animal='mola'|'manta'|'turtle'|Shark
type SchoolMember={
  x:number; y:number; z:number; speed:number; id:number; phase:number;
  height:number; r:number; size:number; stroke:number; drift:number
}
type Floor=(x:number,z:number)=>number
type Update=(seconds:number,camera:T.PerspectiveCamera,diver:T.Vector3)=>void

function animalFor(site:Site):Animal | undefined {
  if (site.kind==='manta' || site.kind==='turtle') return site.kind
  const seen=site.wildlife.join(' ')
  if (/翻车鱼|曼波鱼/.test(seen)) return 'mola'
  if (seen.includes('鲸鲨')) return 'whale'
  if (seen.includes('长尾鲨')) return 'thresher'
  if (seen.includes('蝠鲼')) return 'manta'
  if (site.kind==='shark' || seen.includes('鲨')) return 'reef'
  if (/龟|玳瑁/.test(seen)) return 'turtle'
}

export function createFauna(scene:T.Scene,site:Site,mobile:boolean,floor:Floor) {
  const next=seedFrom('fish-'+site.id)
  const updates:Update[]=[]
  const pose=new T.Object3D()
  const frustum=new T.Frustum()
  const view=new T.Matrix4()
  const shoal=site.kind==='shoal'
  const star=animalFor(site)
  // Preview the rock heights along each route, smoothing out small variations so
  // large swimmers climb over reefs in advance rather than popping up on contact.
  if (star) {
    const sun=star==='mola', ray=star==='manta', green=star==='turtle', whale=star==='whale'
    const size=whale?1.79:green?.86:ray?.92:1
    const shape=sun?mola(mobile):ray?manta(mobile):green?turtle(mobile):shark(star)
    const count=sun||ray||whale?1:2
    const mesh=swimmer(scene,sun?'mola':ray?'manta':green?'turtle':'shark',shape,count)
    const start=ray?-1.07:green?-.61:-.275
    const rx=sun?3.35:green?3.2:whale?9:6.45, rz=green?4:6.35
    const cx=(mobile&&!sun?-.38:.68)+rx*Math.sin(start)
    const focus=sun?2.94:shoal?-6:green?4.6:ray?1.29:.4
    const cz=focus-rz*Math.cos(start)-(mobile&&!green&&!sun?2.05:0)
    const speed=sun?.097:green?.089:whale?.106:ray?.1:.162
    const routes=Array.from({length:count},(_,i)=>{
      const points=Array.from({length:128},(_,j)=>{
        const a=start+j*tau/128+i*2
        const x=cx-rx*Math.sin(a)+i*8, z=cz+rz*Math.cos(a)-i*7
        const y=(sun?-6.93:green?-6.86:ray?-5.48:-5.8)+.65*Math.sin(a*2+1.58)
        const clear=Math.max(floor(x,z),floor(x-1,z),floor(x+1,z)) + (sun?1.85:green?.74:1.33)
        return new T.Vector3(x,Math.min(sun?-1.82:-1.47,Math.max(y,clear)),z)
      })
      const heights=points.map(p=>p.y)
      points.forEach((p,j)=>{
        let sum=0
        for (let k=-8;k<=8;k++) sum+=heights[(j+k+128)%128]
        p.y=Math.max(sum/17,heights[j]-.44)
      })
      return new T.CatmullRomCurve3(points,true)
    })
    const dir=new T.Vector3()
    updates.push(t=>{
      routes.forEach((route,i)=>{
        const u=(t*speed/tau)%1
        route.getPoint(u,pose.position)
        route.getTangent(u,dir)
        const pitch=-Math.asin(dir.y)+(ray?-.092:0)
        pose.rotation.set(pitch,Math.atan2(dir.x,dir.z),ray?.25*Math.sin(t*.45)+.21:green?-.26:.14,'YXZ')
        pose.scale.setScalar(size*(1-i*.25))
        mesh.add(pose,i,frustum)
      })
      mesh.flush()
    })
  }

  // Keep each route's seed and speed, but draw all groups of a species once.
  const schools=new Map<Fish,SchoolMember[]>()
  function school(kind:Fish, number:number, x:number,y:number,z:number, radius:number, scale:number) {
    const count=mobile?Math.ceil(number*.54):number
    const jack=kind==='jack', spiral=jack&&shoal&&number>100
    const members=schools.get(kind)??[]
    schools.set(kind,members)
    const start=members.length
    for(let i=0;i<count;i++){
      const layer=next()-.5
      members.push({
        x,y,z,id:i,speed:0,
        phase:spiral?i*2.4:(next()-.5)*(jack?2.8:1.96),
        height:layer*(spiral?5.2:jack?2:1.25),
        r:radius*(.8+.39*next())+(spiral?layer*1.61:0),
        size:scale*(.64+next()*.55),
        stroke:next()*tau, drift:next()*.26
      })
    }
    const speed=spiral?.32:jack?.142:.29+next()*.08
    for(let i=start;i<members.length;i++)members[i].speed=speed
  }
  const sardines=site.wildlife.some(n=>n.includes('沙丁鱼'))
  if (shoal) school('jack',sardines?370:246,.24,-5.5,-.92,3.38,sardines?.37:.76)
  else school('jack',50,star?-8:1.7,-4.46,-12.6,6.6,.64)
  school('bannerfish',9,-3.3,-7.63,2.41,2.15,.41)
  school('tang',13,2.48,-7.74,-.52,3.24,.36)
  school('anthias',34,-.56,-7.35,-2.19,3.05,.242)
  school('anthias',23,4.66,-6.8,-10.8,4,.28)
  school('tang',20,-5,-6.84,9.9,3.6,.47)
  // Feeders along the drop-off keep deep excursions populated.
  const side=floor(18,-22)<floor(-18,-22)?1:-1
  school('jack',24,side*14,-site.depth*.65,-24,5.5,.92)
  school('anthias',20,-side*13,-site.depth*.72,-22,4.2,.37)
  school('tang',13,side*16,-8.1,15,4.1,.48)
  function avoid(center:T.Vector3) {
    const p=pose.position
    const d2=p.distanceToSquared(center)
    if(d2>=1.94*1.94)return
    const away=smooth(1.94,.32,Math.sqrt(d2))
    p.x+=away*Math.tanh(3*(p.x-center.x))*.78
    p.z+=away*Math.tanh(3*(p.z-center.z))*.45
    p.y=Math.min(-.65,Math.max(p.y+away*.46,floor(p.x,p.z)+.46))
  }
  for(const [kind,members] of schools){
    const slim=kind==='jack' && (sardines || site.wildlife.some(n=>n.includes('梭鱼')))
    const mesh=swimmer(scene,'fish',fish(kind,slim,mobile),members.length)
    updates.push((t,camera,diver)=>{
      const detached=camera.position.distanceToSquared(diver)>.36
      for (const m of members) {
        const a=m.phase+t*m.speed+.08*Math.sin(m.stroke+t*.66)
        const sway=Math.sin(t*(1.04+m.drift)+m.stroke)
        const fx=m.x+m.r*Math.sin(a), fz=m.z+m.r*Math.cos(a)
        const fy=m.y+m.height+.21*sway+.26*Math.sin(a)
        pose.position.set(fx,Math.min(-.65,Math.max(fy,floor(fx,fz)+.46)),fz)
        // Always react to the diver, and leave room for an orbiting camera.
        avoid(diver)
        if(detached)avoid(camera.position)
        pose.rotation.set(.114*sway,Math.PI/2+a+.09*Math.cos(t*2+m.stroke),-.12+.09*sway,'YXZ')
        pose.scale.setScalar(m.size)
        mesh.add(pose,m.id,frustum)
      }
      mesh.flush()
    })
  }
  return {update(t:number,camera:T.PerspectiveCamera,diver:T.Vector3=camera.position) {
    camera.updateWorldMatrix(true,false)
    frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for (const update of updates) update(t,camera,diver)
  }}
}
