import { BufferGeometry, Color, Float32BufferAttribute } from 'three'

export type Point = [number, number, number]
type Pigment = number | Color
export const tau = Math.PI * 2
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (a: number, b: number, x: number) => {
  const v = Math.max(0, Math.min(1, (x-a)/(b-a)))
  return v*v*(3-2*v)
}

// Build an animal in a single draw, with +Z pointing from tail to nose.
export class Skin {
  private positions: number[] = []
  private colors: number[] = []
  private triangles: number[] = []

  private detail:number

  constructor(detail=1) {
    this.detail=detail
  }

  patch(nx: number, ny: number, sample: (u: number, v: number) => [...Point, Pigment]) {
    // Keep the centerline and mirrored edge samples on the mobile mesh.
    // Eyes and thin fins already use only a few vertices per ring.
    if (this.detail<1) {
      if (nx>4) nx=Math.max(4,2*Math.round(nx*this.detail/2))
      if (ny>4) ny=Math.max(4,2*Math.round(ny*this.detail/2))
    }
    const start = this.positions.length / 3
    for (let j=0; j<=ny; j++) {
      for (let i=0; i<=nx; i++) {
        const [x,y,z,ink] = sample(i/nx, j/ny)
        const color = typeof ink === 'number' ? new Color(ink) : ink
        this.positions.push(x,y,z)
        this.colors.push(color.r,color.g,color.b)
        if (i && j) {
          const k = start + j*(nx+1) + i
          this.triangles.push(k-nx-2,k-nx-1,k, k-nx-2,k,k-1)
        }
      }
    }
  }

  oval([x,y,z]: Point, [rx,ry,rz]: Point, ink: Pigment, n=12) {
    this.patch(n,n/2,(u,v)=>{
      const a = (v-0.5)*Math.PI
      return [x+rx*Math.cos(a)*Math.sin(u*tau),y+ry*Math.sin(a),z+rz*Math.cos(a)*Math.cos(u*tau),ink]
    })
  }

  // Rounded leading edge and thin trailing edge on each fin.
  fin(root: Point, tip: Point, baseWidth: number, tipWidth: number, thickness: number,
      color: number, sweep=0, n=8, endColor=color) {
    const dx=tip[0]-root[0], dy=tip[1]-root[1], h=Math.hypot(dx,dy)
    this.patch(n,10,(u,v)=>{
      const a = (1-Math.cos(v*tau))/2
      const r = Math.sin(v*tau) * thickness * (1-u)
      const z = mix(root[2],tip[2],u) - mix(baseWidth, tipWidth, u)*a + sweep*u*(1-u)*4*a
      return [root[0]+u*dx-dy/h*r,root[1]+u*dy+dx/h*r,z,
        new Color(color).lerp(new Color(endColor),smooth(.76,.96,u))]
    })
  }

  geometry() {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position',new Float32BufferAttribute(this.positions,3))
    geometry.setAttribute('color',new Float32BufferAttribute(this.colors,3))
    geometry.setIndex(this.triangles)
    geometry.computeVertexNormals()
    return geometry
  }
}
