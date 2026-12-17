import { BufferAttribute, BufferGeometry, Color, Vector3 } from 'three'
export type Random = () => number
export const tau = Math.PI*2

export function seedFrom(id:string): Random {
  let seed = 137
  for(const ch of id) seed = (Math.imul(seed,31) + ch.charCodeAt(0))|0
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

// Accumulate the reef into indexed meshes, avoiding a scene node per polyp.
export class Batch {
  readonly xyz:number[]=[]
  readonly rgb:number[]=[]
  readonly index:number[]=[]
  readonly sand:number[]=[]

  point(x:number,y:number,z:number,c:Color,k=1,sand=0){
    this.xyz.push(x,y,z)
    this.rgb.push(c.r*k,c.g*k,c.b*k)
    this.sand.push(sand)
  }

  get next(){return this.sand.length}

  stitch(ring:number,count:number,lowerPole=false,upperPole=false){
    for(let i=0;i<count;i++){
      const a=ring+i,b=ring+(i+1)%count
      if(!lowerPole)this.index.push(a,a+count,b)
      if(!upperPole)this.index.push(a+count,b+count,b)
    }
  }

  stem(base:Vector3, end:Vector3, w:number, tip:number, c:Color, k:number, sides=5){
    const axis = new Vector3().subVectors(end,base).normalize()
    const x = new Vector3(0,0,1)
    if (Math.abs(axis.z)>.89) x.set(1,0,0)
    x.cross(axis).normalize()
    const z = x.clone().cross(axis)
    const ring = this.next
    for(let j=0;j<2;j++){
      const p = j?end:base, r=j?tip:w
      for(let i=0;i<sides;i++){
        const dx=r*Math.cos(i*tau/sides),dz=r*Math.sin(i*tau/sides)
        this.point(p.x+x.x*dx+z.x*dz,p.y+x.y*dx+z.y*dz,p.z+x.z*dx+z.z*dz,c,k+(j?.28:0))
      }
    }
    this.stitch(ring,sides)
    if(tip>0) for(let i=1;i<sides-1;i++)
      this.index.push(ring+sides,ring+sides+i+1,ring+sides+i)
  }

  geometry(mobile:boolean){
    const g = new BufferGeometry()
    g.setAttribute('position',new BufferAttribute(new Float32Array(this.xyz),3))
    if(mobile){
      // A square-root encoding retains shadow gradients and HDR coral tips.
      // The fourth byte stores the substrate. Keep world positions exact.
      const rgba=new Uint8Array(this.sand.length*4)
      for(let i=0;i<this.sand.length;i++){
        for(let j=0;j<3;j++)rgba[i*4+j]=Math.min(255,Math.round(255*Math.sqrt(this.rgb[i*3+j]*.5)))
        rgba[i*4+3]=this.sand[i]
      }
      g.setAttribute('shade',new BufferAttribute(rgba,4,true))
    } else {
      g.setAttribute('shade',new BufferAttribute(new Float32Array(this.rgb),3))
      g.setAttribute('sand',new BufferAttribute(new Uint8Array(this.sand),1))
    }
    g.setIndex(this.index)
    g.computeVertexNormals()
    if(mobile){
      const normals=g.getAttribute('normal')
      const data=new Int8Array(normals.array.length)
      for(let i=0;i<data.length;i++)data[i]=Math.round(normals.array[i]*127)
      g.setAttribute('normal',new BufferAttribute(data,3,true))
    }
    return g
  }
}
