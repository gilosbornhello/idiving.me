import * as T from 'three'
import type { Site } from '../sites'
import { Batch, seedFrom, tau } from './geometry'
import { garden } from './coral'
import { sea } from './water'
import { wreckage, oilRig } from './wreck'
import { habitat } from './habitat'

const clamp = (v:number)=> Math.max(0,Math.min(1,v))
const smooth = (v:number) => {
  v=clamp(v)
  return v*v*(3-2*v)
}
type Rock = {x:number;y:number;z:number;rx:number;ry:number;rz:number}

export function createOcean(scene:T.Scene,site:Site,mobile:boolean){
  const biome=habitat(site)
  const water=sea(scene,site.visibility,mobile,biome)
  const rand=seedFrom(site.id)
  const phase=rand()*tau
  const side=rand()>.5?1:-1
  const cliff=biome.wall
  const wreck=site.kind==='wreck'
  const cavern=biome.arch
  const open=site.kind==='shark'||site.kind==='shoal'
  const live=site.kind==='reef'||site.kind==='turtle'
  const amplitude=site.depth-10
  const line=(z:number)=>Math.sin(.29*z+phase)*1.52
  function bed(x:number,z:number) {
    const drop=cliff ? smooth((x*side-1+line(z)*.66)/4) : smooth((-z-(wreck?16:6)+line(x)*1.65)/(wreck?14:21))
    const x1=x-line(z)
    const swell=.35*Math.sin(.44*z+phase)+.28*Math.sin(.86*x+.25*z)+.24*Math.sin(.69*z-.54*x)
    const edge=Math.exp(-Math.pow((Math.abs(x1)-7)/3.8,2))*(1.35+.7*Math.cos(z*.28+phase))
    const bump=live ? .78 : open ? .19 : .55
    return Math.max(-site.depth,-10.45-drop*amplitude+swell + edge*bump)
  }
  const stones:Rock[]=[]
  const addRock=(x:number,z:number,r:number,h:number) => {
    const rx=r*(.78+rand()*.38), rz=r*(.87+rand()*.4)
    const top=Math.min(-1.75,bed(x,z)+h)
    const ry=h*.9
    stones.push({x,y:top-ry,z,rx,ry,rz})
  }

  // Leave the initial heading open. Two spurs frame the channel, with a
  // gentler shelf below the camera, a drop-off and an outer ring of pinnacles.
  for (const s of [-1,1]){
    for(let j=0;j<10;j++){
      const z=5.6-j*2.85
      const x=s*(biome.span+4.6+.47*Math.sin(j*.88+phase)+j*.59)+line(z)*.38
      if(wreck && s<0 && z<1)continue
      if(biome.flats && j%2)continue
      if(biome.double && s>0 && z<1 && z> -11)continue
      const tall=(cliff && s!==side)||(cavern && z<0)
      const h= (tall? 4 : (open||biome.flats?1:2)) + rand()*1.26 + (j>.5?.7:0)
      addRock(x,z,2.05+rand()*.65,h)
      addRock(x-s*(1.05+rand()),z+.8,1+rand()*.5,h*.48)
      addRock(x+s*(1.85+rand()),z-1,2.4,h*(1+rand()*.54))
    }
  }
  if(biome.spires) {
    for(const s of [-1,1]){
      const x=5.2*s, z=-1.5-5.2*rand()
      if(site.id==='twin-rocks'||s===side){
        addRock(x,z,2.6,7.75)
        addRock(x+s*1.22,z-2,2.81,5.9)
      }
    }
  }
  for(let i=0;i<44;i++){
    const a=rand()*tau, r=14+rand()*30
    const x=Math.cos(a)*r,z=Math.sin(a)*r
    if(z<4 && Math.abs(x)<7.2)continue
    if(wreck && x<4 && x>-17 && z<2 && z>-24)continue
    const h=1.4+rand()*(open?2.3:5.2)
    for(let j=0;j<4;j++)addRock(x+rand()*4-2,z+rand()*4-2,1.2+rand()*2,h*(.6+.6*rand()))
  }
  for(let i=0;i<25;i++){
    const a=tau*(i+rand()*.72)/25
    const d=35+rand()*13
    addRock(Math.cos(a)*d,Math.sin(a)*d,5+rand()*5,4+rand()*(open?6:13))
  }

  // Stamp each shadow only into grid cells reached by that boulder.
  const rows=mobile?106:146
  const coord=(i:number)=>(i/rows-.5)*101
  const grid=(x:number)=>Math.max(0,Math.min(rows,Math.floor((x/101+.5)*rows)))
  const shadows=new Float32Array((rows+1)**2).fill(1)
  for(const s of stones) {
    const rx=(s.rx+1)*1.1, rz=(s.rz+1)*1.1
    const left=grid(s.x-rx),right=grid(s.x+rx)
    const back=grid(s.z+.23-rz),front=grid(s.z+.23+rz)
    for(let j=back;j<=front;j++)for(let i=left;i<=right;i++) {
      const dx=(coord(i)-s.x)/(s.rx+1), dz=(coord(j)-s.z-.23)/(s.rz+1)
      const cell=j*(rows+1)+i
      shadows[cell]=Math.min(shadows[cell],.15+.85*smooth((dx*dx+dz*dz-.25)*1.22))
    }
  }
  const batch=new Batch()
  // Large distant formations share the terrain draw. Keep groups of finer
  // colonies in separate bounds so a turn can cull the entire flank.
  const tiles=new Map<number,Batch>()
  function tile(x:number,z:number) {
    const key = Math.floor(x/9)*20 + Math.floor(z/9)
    let target = tiles.get(key)
    if(!target) {
      target = new Batch()
      tiles.set(key,target)
    }
    return target
  }
  const {rock,grow,grass,select}=garden(batch,rand,mobile,biome)
  const sand=new T.Color(biome.sand)
  for(let j=0;j<=rows;j++)for(let i=0;i<=rows;i++){
    const x=coord(i),z=coord(j)
    const p=batch.next
    batch.point(x,bed(x,z),z,sand,(.91+.14*rand())*shadows[p],1)
    if(i&&j)batch.index.push(p-rows-2,p-1,p-rows-1,p-rows-1,p-1,p)
  }

  for(const s of stones){
    const {x,y,z,rx,ry,rz}=s
    const near=x*x+(z-4)*(z-4)<147
    const middle=x*x+z*z<740
    select(middle?tile(x,z):batch)
    rock(x,y,z,rx,ry,rz,near)
    if(!middle || (mobile && !near && rand()<.68))continue
    const count=near?(mobile?4:7):2
    for(let j=0;j<count;j++){
      const a=tau*(j+rand()*.78)/count, r=Math.sqrt(rand())*.91
      const h=Math.sqrt(1-Math.pow(r,2.94))
      const p=new T.Vector3(x+rx*r*Math.cos(a),y+ry*h-.16,z+rz*r*Math.sin(a))
      const size=.34+rand()*(near ? .69 : 1.36)
      const fine=near && !mobile && j%4===0
      if (near && j<3)rock(p.x,p.y,p.z,size*.66,size*.34,size*.64,false)
      if (near||rand()<.5)grow(p,size,fine)
    }
  }
  for(let i=0;i<(mobile?100:235);i++){
    const z=rand()*42-17, x=line(z)+(rand()>.5?1:-1)*(.5+rand()*14)
    const r=.085+.57*rand()**2
    select(tile(x,z))
    rock(x,bed(x,z),z,r,.65*r,r*.83,false)
    const p=new T.Vector3(x,bed(x,z)+r*.22,z)
    if(rand()>.4)grass(p,r*1.25+.16)
    else if(rand()>.5)grow(p,r,false)
  }

  // Colonies on the inner faces receive the finest branches where viewers
  // swim close to the outcrop. Keep a continuous sandy centerline.
  for (const s of [-1,1]){
    for(let j=0;j<(mobile?11:18);j++){
      const z=5.7-(j/(mobile?11:18))*10+rand()*.3
      const x=s*(biome.span+2.92+rand()*.85+.9*Math.sin(z*.53+phase))
      if(wreck && z<.4)continue
      if(biome.double && s>0 && z<2.5) continue
      select(tile(x,z))
      const ground=bed(x,z)
      const size=(.53+.47*rand())*(open?.72:1)
      const h=(1+.92*rand())*size
      rock(x,ground+.35*h,z,size*1.34,h,size*1.2,true)
      stones.push({x,y:ground+.35*h,z,rx:size*1.34,ry:h,rz:size*1.2})
      const p=new T.Vector3(x-s*size*.4,ground+1.12*h,z)
      grow(p,size+rand()*.49,!mobile,j%4===0?.04:j%3===0?.31:j%2===0?.48:.79)
      const lower=p.clone().add(new T.Vector3(-s*size*.55,-h*.34,size*.5))
      grow(lower,size*.74,false)
      grass(lower,size)
    }
  }
  select(batch)
  const ship = wreck ? wreckage(batch,seedFrom('ship-'+site.id),grow,site.id)
    : biome.rig ? oilRig(batch,grow) : undefined
  const bridge = -5.8
  const tunnelEnd = biome.canyon?-13.2:bridge
  if(cavern) {
    for(let k=bridge;k>=tunnelEnd;k-=3.6)for(let i=-6;i<=(biome.double?3:6);i++){
      const x=i*.99
      const depth=2.36+x*x*.117
      rock(x,-depth*.44,k+rand()*.45,2.08,depth*.57,2.24,true)
      if(i<=-4 || (biome.double ? i===3 : i>=4)) {
        addRock(x,k,biome.double && i===3 ? 1.39 : 2.19,7)
        const s = stones[stones.length-1]
        rock(s.x,s.y,s.z,s.rx,s.ry,s.rz,true)
      }
    }
  }
  if(biome.double){
    // A second window opens to the right of the main channel.
    for(let i=3;i<=11;i++){
      const x=i*.94, d=2.22+(x-6.8)**2*.147
      rock(x,-d*.44,bridge,2.08,d*.57,2.24,true)
      if(i===11) {
        addRock(x,bridge,2.37,7)
        const s=stones[stones.length-1]
        rock(s.x,s.y,s.z,s.rx,s.ry,s.rz,true)
      }
    }
  }
  const geometry=[batch,...tiles.values()].map(group=>group.geometry(mobile))
  water.bake(geometry)
  for(const g of geometry) scene.add(new T.Mesh(g,water.reefMaterial))
  // Fish also query the floor on each frame. Bin the rock footprints once so
  // an entire school only touches the handful of nearby collision shapes.
  const cell=(x:number,z:number)=>x*64+z
  const footprints=new Map<number,Rock[]>()
  for(const s of stones){
    const left=Math.floor((s.x-s.rx-.16)/5), right=Math.floor((s.x+s.rx+.16)/5)
    const back=Math.floor((s.z-s.rz-.16)/5), front=Math.floor((s.z+s.rz+.16)/5)
    for(let i=left;i<=right;i++)for(let j=back;j<=front;j++){
      const key=cell(i,j)
      const group=footprints.get(key)
      if(group)group.push(s)
      else footprints.set(key,[s])
    }
  }
  function floor(x:number,z:number){
    let f=Math.max(bed(x,z),ship?.(x,z)??-Infinity)
    const nearby=footprints.get(cell(Math.floor(x/5),Math.floor(z/5)))
    if(nearby)for(const s of nearby){
      const a=Math.abs(x-s.x)/(s.rx+.16)
      if(a>=1)continue
      const b=Math.abs(z-s.z)/(s.rz+.16)
      const r2=a*a+b*b
      if(r2<1)f=Math.max(f,s.y+s.ry*Math.sqrt(1-r2**1.47)+.33)
    }
    return Math.min(-1.3,f)
  }
  function ceiling(x:number,z:number) {
    if(!cavern || z>bridge+3.16 || z<tunnelEnd-3.16 || x< -7.8 || x>(biome.double?11:7.8))return 0
    const d=biome.double && x>3.4?x-6.8:x
    const center=-3-.14*d*d
    return Math.min(0,Math.max(center,floor(x,z)+1.23))
  }
  return {update:water.update, floor, ceiling}
}
