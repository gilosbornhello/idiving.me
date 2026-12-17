import { Color, Vector3 } from 'three'
import { Batch, type Random, tau } from './geometry'
import type { Habitat } from './habitat'

const palette = (colors:string) => colors.split(' ').map(c=>new Color('#'+c))
const antlers = palette('fed586 f6bd7e e9e39c f3bb9e fb8250 ecc08f c899fb 6fd6ca')
const fans = palette('ec4732 ff684c f2841d ce3d69 ff8733')
const tubes = palette('f28920 e58d25 f9ca41 9860db cd4b5e')
const plates = palette('d57836 c5cd70 e59b58 a099d5 87be78 ee9b71 f9b151')
const stone = palette('67503f 61614e 486058 623c45 684859 728341')
const cream = new Color('#ffebbd')
const green = palette('5a9129 47834c 3a9274 c4c835')

export function garden(batch:Batch, random:Random, mobile:boolean, habitat:Habitat) {
  const pick = (list:Color[])=>list[Math.floor(random()*list.length)]
  const colorShift = random()
  const dominant = pick(antlers)
  const rock = (x:number,y:number,z:number,rx:number,ry:number,rz:number,near:boolean) => {
    const c = pick(stone)
    const seg = near? (mobile ? 11 : 17) : 8
    const rows = near? (mobile ? 6 : 10) : 5
    const phase = random()*6
    for(let j=0;j<=rows;j++){
      const h = j/rows
      const dy = -Math.cos(Math.PI*h)
      const r = Math.pow(Math.max(0,1-dy*dy),.34)
      const ring = batch.next
      for(let i=0;i<seg;i++){
        const a=i*tau/seg
        const tilt = Math.sin(phase+3*a)*.073 + .069*Math.cos(5*a-3*h) + (random()-.5)*.123
        const scale = r*(1+tilt)
        batch.point(x+rx*Math.cos(a)*scale,y+ry*(dy+tilt*r*.81),z+rz*Math.sin(a)*scale,
          random()>.68 ? pick(stone) : c, (.14+.82*h)*(.36+random()), 2)
      }
      if(j) batch.stitch(ring-seg,seg,j===1,j===rows)
    }
  }

  function staghorn(p:Vector3, size:number, fan:boolean, fine:boolean) {
    const accent = habitat.accent
    const c = accent && random()<.83 ? accent : fan ? pick(fans) : random()<.36 ? dominant : pick(antlers)
    const yaw = fan ? random()*2-1 : random()*tau
    const arms = fan ? (fine?5:4) : fine ? 7 : 5
    const depth = fan ? (fine? 5:3) : (fine? 3:2)
    function fork(from:Vector3, angle:number, spread:number, n:number){
      const len = size*(.27+.22*random())*Math.pow(.78,depth-n)
      const r = .01*size*(n+1)*(fan ? .57 : 1.16)
      const end = from.clone().addScaledVector(new Vector3(
        Math.sin(yaw)*spread+Math.cos(yaw)*Math.sin(angle),
        Math.cos(angle),
        Math.cos(yaw)*spread-Math.sin(yaw)*Math.sin(angle)
      ),len)
      batch.stem(from,end,r,r*.72,c,1.48-n*.18,fine?4:3)
      if(n===1)return
      const next = angle*.68
      const shift = fan ? .1 : .58
      fork(end,next-.66*random()-.03,spread*.5+(random()-.5)*shift,n-1)
      fork(end,next+.68*random()+.04,spread*.5-(random()-.5)*shift,n-1)
    }
    for(let i=0;i<arms;i++){
      const a = i*tau/arms
      const angle=fan ? -1.1+2.2*(i+.25)/arms : Math.sin(a)*(1.23*random()+.45)
      const spread=fan ? (random()-.5)*.15 : Math.cos(a)
      fork(p,angle,spread,depth)
    }
  }

  function tube(p:Vector3,size:number,c:Color) {
    const count = mobile?7:9
    const slope = random()-.5, bend=random()-.5
    const radius = .10+random()*.12
    for (const [h,r,k] of [[0,.74,.35],[.36,1,.75],[.9,.93,.86],[1,1.1,1.3],[1,.76,1.45],[.6,.56,.08],[.56,0,.04]]) {
      const ring = batch.next
      for(let i=0;i<count;i++){
        const a = i*tau/count
        batch.point(p.x+size*(slope*h+radius*r*Math.cos(a)),p.y+size*(h+.035*Math.cos(a*3)),
          p.z+size*(bend*h+radius*r*Math.sin(a)),c,k*(.8+random()*.36))
      }
      if (h>0) batch.stitch(ring-count,count)
    }
  }

  function platter(p:Vector3,size:number,c:Color) {
    const count=mobile ? 11 : 16
    const slope = random()-.5
    const rim = c.clone().lerp(cream,.43)
    const phase = random()*tau
    for (const [r,h,k] of [[.045,-.18,.16],[.56,.06,.24],[1,.14,.88],[.94,.17,1],[.74,.13,.9],[.01,.05,.34]]){
      const ring = batch.next
      for(let i=0;i<count;i++){
        const a=i*tau/count
        const radius=size*r*(1+.084*Math.sin(4*a+phase)+.056*Math.sin(7*a-phase))
        const y=size*h+radius*(.068*Math.cos(3*a)+.054*Math.cos(5*a+phase)+.38*slope*Math.cos(a))
        batch.point(p.x+Math.cos(a)*radius,p.y+y,p.z+Math.sin(a)*radius,r>.9?rim:c,k*(.7+.45*random()))
      }
      if(h>0)batch.stitch(ring-count,count)
    }
  }

  function grass(p:Vector3,size:number) {
    const c = pick(green)
    for(let i=0;i<12;i++){
      const a = random()*tau
      const x = p.x+size*.35*Math.cos(a), z=p.z+size*.35*Math.sin(a)
      const k=batch.next
      batch.point(x-.065*size,p.y,z,c,.1)
      batch.point(x+.065*size,p.y,z,c,.23)
      batch.point(x+(.55*Math.cos(a)+.32)*size,p.y+size*(.42+.63*random()),z+.8*size*Math.sin(a),c,1.5)
      batch.index.push(k,k+1,k+2)
    }
  }

  function grow(p:Vector3,size:number,fine:boolean,recipe?:number) {
    const kind=habitat.growth!==undefined && random()<.58 ? habitat.growth : recipe??(random()+colorShift)%1
    if(kind<.2) {
      staghorn(p,size*1.2,true,fine)
    } else if(kind<.45) {
      staghorn(p,size,false,fine)
    } else if(kind<.67) {
      const c = pick(tubes)
      for(let i=0;i<(fine?6:3);i++) {
        const a = random()*tau
        tube(p.clone().add(new Vector3(Math.cos(a)*size*.21,0,Math.sin(a)*size*.21)),(.45+random()*.74)*size,c)
      }
    } else if(kind<.91) {
      const c = pick(plates)
      for(let i=0;i<(fine?6:3);i++){
        const a = random()*tau
        const q = p.clone().add(new Vector3(Math.cos(a)*size*.34,(i*.074-.05)*size,Math.sin(a)*size*.34))
        batch.stem(p,q,size*.11,size*.059,c,.28,4)
        platter(q,size*(.52+.43*random()),c)
      }
    } else {
      grass(p,size)
    }
  }
  return {rock,grow,grass,select:(next:Batch)=>{ batch=next }}
}
