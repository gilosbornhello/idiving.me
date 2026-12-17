import { Color, Vector3 } from 'three'
import { Batch, type Random, tau } from './geometry'

/** A small listing cargo vessel. Coordinates used for deck collision are the
 * same local coordinates as the lofted hull, wheelhouse and forward hold. */
type Grow=(p:Vector3,size:number,fine:boolean)=>void
export function wreckage(batch:Batch, rand:Random, grow:Grow, id:string) {
  const rust = new Color(0x994730)
  const iron = new Color(0x58453a)
  const brass = new Color(0xdf9861)
  const dark = new Color(0x1c1514)
  const rail = new Color(0x965b3a)
  const moss = new Color(0x77874b)
  const deck = new Color(0x9e825c)
  const heading = .86+rand()*.29
  const sin = Math.sin(heading), cos = Math.cos(heading)
  const x0 = -6.15, z0 = -10
  const list=id==='usat-liberty'?.68:id==='htms-sattakut'?-.22:.06
  const height=(x:number,z:number)=> -6.45+z*.074-x*list + .019*Math.max(0,z-5)**2
  const pos=(x:number,y:number,z:number) =>new Vector3(x0+x*cos+z*sin,y+height(x,z),z0-x*sin+z*cos)
  const width=(z:number)=>2.84*(1-.22*Math.max(0,(-6-z)/4)**2-.96*Math.max(0,(z-5)/6)**1.65)
  const bar=(x:number,y:number,z:number,b:number,h:number,l:number,w:number,c=rail,tip=w)=>{
    batch.stem(pos(x,y,z),pos(b,h,l),w,tip,c,.63,w>.25 ? 14 : 6)
  }
  const block=(x:number,y:number,z:number,w:number,h:number,d:number,c:Color)=>{
    const start=batch.next
    for(const dy of [0,h])for(const [a,b] of [[1,-1],[1,1],[-1,1],[-1,-1]])
      batch.point(...pos(x+w*a*.5,y+dy,z+d*b*.5).toArray(),c,dy?1.1:.49)
    batch.stitch(start,4)
    batch.index.push(start+4,start+7,start+6,start+4,start+6,start+5)
  }
  const hullTint=(y:number)=>rand()>.91 ? moss : y>-.8?iron:rand()>.28?rust:rail
  for(let i=0;i<=42;i++){
    const z=i*.5-10, w=width(z)
    const ring=batch.next
    for(const [a,y] of [[1,0],[1,-.25],[.992,-.72],[.967,-1.4],[.912,-2.2],[.76,-3.01],[.5,-4.8],[0,-5.9],
      [-.5,-4.8],[-.76,-3.01],[-.912,-2.2],[-.967,-1.4],[-.992,-.72],[-1,-.25],[-1,0],[-.9,0],[.9,0]]) {
      batch.point(...pos(a*w,y,z).toArray(),y===0?deck:hullTint(y),(.72+rand()*.3)*(1+y*.11))
    }
    if(i)batch.stitch(ring-17,17)
    if(i===0||i===42)for(let j=1;j<14;j++)batch.index.push(ring,ring+j,ring+j+1)
  }
  for(let i=0;i<=42;i++){
    const z=i*.5-10, w=width(z)
    for(const s of [-1,1]){
      if(i)bar(s*w,0,z,s*width(z-.5),0,z-.5,.082,rail)
      if(i%2===0){
        const broken=rand()<.24
        bar(s*w,0,z,s*w,.71,z+(broken?.42:0),.043)
        if(!broken && i)bar(s*w,.71,z,s*width(z-1),.71,z-1,.042)
        if(z<9){
          bar(s*w*.91,-.66,z,s*w*1.024,-.66,z,.205,brass)
          bar(s*w*1.02,-.66,z,s*w*1.034,-.66,z,.162,dark)
        }
      }
      if(rand()>.61)grow(pos(s*w*.93,0,z),.24+rand()*.49,false)
    }
  }
  block(0,0,-4,4.54,1.84,4.8,iron)
  block(0,1.83,-4,4.91,.16,5.16,rail)
  block(0,2,-3.2,3.92,1.08,2.46,deck)
  block(0,3.08,-3.2,4.4,.17,2.9,iron)
  for(const s of [-1,1]){
    for(let i=0;i<4;i++)block(s*2.27,.58,-5.7+1.09*i,.09,.82,.59,dark)
    block(s*1.96,2.35,-3.2,.08,.52,1.89,dark)
    for(let i=0;i<2;i++)block((i+.5)*.91*s,2.34,-1.96,.67,.53,.086,dark)
  }
  bar(0,1.91,-5.4,.07,4.01,-5.72,.72,rust)
  bar(.07,4.01,-5.72,.083,4.32,-5.76,.75,iron)
  bar(.09,4.31,-5.76,.09,4.35,-5.76,.65,dark)
  if(id==='htms-sattakut') {
    bar(0,0,7.94,0,.61,7.94,.81,iron)
    bar(0,.61,7.94,0,1.1,7.94,.54,iron)
    bar(0,1,7.94,1.43,1.31,9.17,.139,iron,.092)
  }
  for(const z of [.27,3.9]){
    block(0,0,z,2.98,.42,2.56,rail)
    block(0,.42,z,2.76,.02,2.28,dark)
  }
  bar(0,.0,5.91,1.56,4.72,5.53,.185,rust,.058)
  bar(-.52,3.46,5.65,2.68,3.46,5.65,.084,iron)
  bar(1.56,4.72,5.53,0,.21,10.5,.018,iron)
  bar(1.56,4.72,5.53,-1,3.28,-2.19,.019,iron)
  for(let i=0;i<8;i++)grow(pos((rand()-.5)*4,3.19,-2.1-rand()*2.2),.45*rand()+.19,false)
  for(let i=0;i<14;i++){
    const a=i*tau/14
    grow(pos(1.57*Math.sin(a),0,7.9+1.33*Math.cos(a)),.25+.3*rand(),false)
  }
  return (x:number,z:number)=>{
    const a=(x-x0)*cos-(z-z0)*sin
    const b=(x-x0)*sin+(z-z0)*cos
    if(b< -10.18||b>11.2||Math.abs(a)>width(b)+.28)return -Infinity
    const bridge = b< -1.4 && b> -6.68
    const top = b< -4.7 && Math.abs(a)<1 ? 4.4 : b< -4.7 ? 2.13:3.36
    return height(a,b)+(bridge ? top : .69)
  }
}

// A partly collapsed braced platform on the artificial reef.
export function oilRig(batch:Batch,grow:Grow) {
  const base=new Vector3(-5.1,-11.8,-4)
  const iron=new Color(0x8e5131), crust=new Color(0xb0845a)
  const width=2.24,height=3.03
  function point(i:number,j:number) {
    const a=i*tau/4+.31
    const r=width*(1-.09*j)
    return new Vector3(Math.cos(a)*r-j*.22,j*height,Math.sin(a)*r).add(base)
  }
  for(let i=0;i<4;i++){
    batch.stem(point(i,0),point(i,3),.28,.19,iron,.66,9)
    for(let j=1;j<=3;j++) {
      const a=point(i,j),b=point(i+1,j)
      batch.stem(a,b,.12,.12,crust,.69)
      batch.stem(point(i+1,j-1),a,.08,.08,iron,.65)
      batch.stem(point(i,j-1),b,.08,.08,iron,.64)
      grow(a,.67,true)
      grow(a.clone().lerp(b,.43),.37,false)
    }
  }
  return (x:number,z:number)=>Math.hypot(x-base.x+.36,z-base.z)<2.35?-2.55:-Infinity
}
