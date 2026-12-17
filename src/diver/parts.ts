import * as T from 'three'
import { caustics } from '../ocean/water'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export type V = [number, number, number]
type Ring = [z:number, xRadius:number, yRadius:number, y?:number, x?:number]
type Hue = number | T.Color
const tau = Math.PI*2
export const rubber=0x121a21, neoprene=0x212d37, panel=0x3c515f, webbing=0x141b20
export const steel=0x9db2bb, silver=0xe3e7e8, brass=0xdc9e53, white=0xf3f7f3
export const axis = (a:V,b:V) => new T.Quaternion().setFromUnitVectors(
  new T.Vector3(0,0,1), new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
)
export const v3=(p:V) => new T.Vector3(...p)

// Keep one indexed mesh per movable joint. The last channel describes
// polished surfaces so glass, metal and neoprene can share one draw.
export class Parts {
  private pos:number[]=[]
  private rgb:number[]=[]
  private shine:number[]=[]
  private indices:number[]=[]

  private vertex(x:number,y:number,z:number,hue:Hue) {
    const c=typeof hue==='number'?new T.Color(hue):hue
    this.pos.push(x,y,z)
    this.rgb.push(c.r,c.g,c.b)
    this.shine.push(hue===silver||hue===steel||hue===brass?1:hue===rubber||hue===neoprene?0:.35)
  }

  // Tilt the fitted hood and regulator together around the base of the neck.
  liftHead(start:number){
    const angle=.105, sin=Math.sin(angle), cos=Math.cos(angle)
    for(let i=start;i<this.pos.length;i+=3){
      const y=this.pos[i+1]-.04, z=this.pos[i+2]+.315
      this.pos[i+1]=.048+cos*y-sin*z
      this.pos[i+2]=-.315+sin*y+cos*z
    }
  }
  get cursor(){ return this.pos.length }

  private insert(geometry:T.BufferGeometry,hue:Hue){
    const offset=this.pos.length/3
    const p=geometry.getAttribute('position')
    for(let i=0;i<p.count;i++) this.vertex(p.getX(i),p.getY(i),p.getZ(i),hue)
    const index=geometry.index
    for(let i=0;i<(index?.count??p.count);i++)this.indices.push(offset+(index?index.getX(i):i))
    geometry.dispose()
  }

  box(hue:Hue,c:V,size:V,r=0,rotation:V=[0,0,0]){
    const g=r?new RoundedBoxGeometry(...size,1,r):new T.BoxGeometry(...size)
    this.insert(g.rotateX(rotation[0]).rotateY(rotation[1]).rotateZ(rotation[2]).translate(...c),hue)
  }
  oval(hue:Hue,c:V,radii:V,n=12){
    this.insert(new T.SphereGeometry(1,n,Math.ceil(n*.66)).scale(...radii).translate(...c),hue)
  }
  bar(hue:Hue,a:V,b:V,r:number,n=10,rEnd=r) {
    const d=v3(a).distanceTo(v3(b)), mid=v3(a).lerp(v3(b),.5)
    const g=new T.CylinderGeometry(rEnd,r,d,n).rotateX(Math.PI/2).applyQuaternion(axis(a,b))
    this.insert(g.translate(mid.x,mid.y,mid.z),hue)
  }
  path(hue:Hue,r:number,points:V[],segments=points.length*3,sides=7){
    const spline=new T.CatmullRomCurve3(points.map(v3))
    this.insert(new T.TubeGeometry(spline,segments,r,sides,false),hue)
  }

  // A periodic cross-section swept along a limb, cylinder or flexible hose.
  surface(sides:number,rows:number,sample:(angle:number,i:number)=>[...V,Hue]){
    const base=this.pos.length/3
    for(let j=0;j<rows;j++) for(let i=0;i<sides;i++){
      this.vertex(...sample(i*tau/sides,j))
      if(!j)continue
      const a=base+(j-1)*sides+i, b=base+(j-1)*sides+(i+1)%sides
      this.indices.push(a,b,b+sides,a,b+sides,a+sides)
    }
  }
  shape(hue:Hue,rings:Ring[],n=16){
    this.surface(n,rings.length,(a,i)=>{
      const [z,rx,ry,y=0,x=0]=rings[i]
      return [x+rx*Math.cos(a),y+ry*Math.sin(a),z,hue]
    })
  }
  hose(points:V[],r:number,ribs:number) {
    const curve=new T.CatmullRomCurve3(points.map(v3)), steps=ribs*2
    const {normals,binormals}=curve.computeFrenetFrames(steps,false)
    const centers=curve.getSpacedPoints(steps)
    this.surface(10,steps+1,(a,i)=>{
      const radius=i%2?r:r*.82
      const pt=centers[i].clone().addScaledVector(normals[i],radius*Math.cos(a))
        .addScaledVector(binormals[i],radius*Math.sin(a))
      return [pt.x,pt.y,pt.z,i%2?0x34434b:rubber]
    })
  }
  mesh(material:T.Material,name:string){
    const g=new T.BufferGeometry()
    g.setIndex(this.indices)
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
    g.setAttribute('polish',new T.Float32BufferAttribute(this.shine,1))
    g.computeVertexNormals()
    const mesh=new T.Mesh(g,material)
    mesh.name=name
    return mesh
  }
}

export function suitMaterial(bend?:T.IUniform<number>){
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,side:T.DoubleSide})
  // Share the reef's wave texture and sunlight direction without taking
  // ownership. The same rig also renders in a dry equipment preview.
  const waves={value:null}, beam={value:new T.Vector3(0,1,0)}, t={value:0}
  material.onBeforeRender=(_,scene)=>{
    const water=scene.userData.water
    if(!water)return
    waves.value=water.waves.value
    beam.value=water.beam.value
    t.value=water.t.value
  }
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{waves,beam,t})
    // Bend soft blades on the GPU. The boot and ankle remain rigid.
    shader.uniforms.finBend=bend??{value:0}
    shader.vertexShader='varying vec3 vWaterPos; uniform float finBend; attribute float polish; varying float vPolish;\n'+
      shader.vertexShader
        .replace('#include <beginnormal_vertex>',`
          #include <beginnormal_vertex>
          float span=max(0.,position.z-.176);
          objectNormal.z-=1.02*finBend*span*objectNormal.y;
        `)
        .replace('#include <begin_vertex>',`
          #include <begin_vertex>
          transformed.y+=.51*finBend*span*span;
          vPolish=polish;
          vWaterPos=(modelMatrix*vec4(transformed,1.)).xyz;
        `)
    shader.fragmentShader='varying vec3 vWaterPos; varying float vPolish;\n'+shader.fragmentShader
      .replace('void main() {',caustics+'\nvoid main() {')
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        if(opacity<.999 && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>opacity) discard;
        diffuseColor.rgb*=mix(1.,causticLight(vWaterPos),.66);
      `)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(.78,.27,vPolish);')
      .replace('#include <opaque_fragment>',`
        float edge=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
        outgoingLight+=vec3(.34,.76,1.)*(.045+.14*vPolish)*edge;
        #include <opaque_fragment>
      `)
  }
  return material
}
