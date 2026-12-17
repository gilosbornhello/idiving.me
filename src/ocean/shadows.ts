import * as T from 'three'

// The reef is static. Rasterize a small orthographic height field once in
// refracted sunlight coordinates. Its four channels hold adjacent depths for
// a four-tap filtered comparison without another render pass.
export function bakeCover(meshes:T.BufferGeometry[],beam:T.Vector3,mobile:boolean) {
  const n=mobile?384:576
  const heights=new Float32Array(n*n).fill(-48)
  const scale=n/96, sx=beam.x/beam.y, sz=beam.z/beam.y
  for(const g of meshes) {
    const pos=g.getAttribute('position')
    const material=g.getAttribute(mobile?'shade':'sand')
    const idx=g.index!.array
    const xy=new Float32Array(pos.count*2)
    for(let i=0;i<pos.count;i++) {
      xy[2*i]=(pos.getX(i)-pos.getY(i)*sx)*scale+n*.5-.5
      xy[2*i+1]=(pos.getZ(i)-pos.getY(i)*sz)*scale+n*.5-.5
    }
    for(let i=0;i<idx.length;i+=3){
      const a=idx[i],b=idx[i+1],c=idx[i+2]
      if(mobile ? material.array[a*4+3]===1 : material.array[a]===1)continue
      const x=xy[2*a],y=xy[2*a+1],u=xy[2*b],v=xy[2*b+1],p=xy[2*c],q=xy[2*c+1]
      const left=Math.max(0,Math.ceil(Math.min(x,u,p))),right=Math.min(n-1,Math.floor(Math.max(x,u,p)))
      const bottom=Math.max(0,Math.ceil(Math.min(y,v,q))),top=Math.min(n-1,Math.floor(Math.max(y,v,q)))
      if(left>right||bottom>top)continue
      const det=(u-x)*(q-y)-(v-y)*(p-x)
      if(Math.abs(det)<1e-7)continue
      const h=pos.getY(a),dh=pos.getY(b)-h,kh=pos.getY(c)-h
      for(let j=bottom;j<=top;j++)for(let k=left;k<=right;k++){
        const l=((k-x)*(q-y)-(j-y)*(p-x))/det
        const m=((j-y)*(u-x)-(k-x)*(v-y))/det
        if(l>=0 && m>=0 && l+m<=1)heights[j*n+k]=Math.max(heights[j*n+k],h+l*dh+m*kh)
      }
    }
  }
  if(mobile) {
    // A single normalized byte per vertex replaces the shadow atlas and
    // per-fragment depth comparisons on phones. Positions never deform.
    function shade(i:number,y:number) {
      const x=Math.max(0,Math.min(1,(heights[i]-y-.24)*1.1))
      return x*x*(3-2*x)
    }
    for(const geometry of meshes) {
      const pos=geometry.getAttribute('position')
      const cover=new Uint8Array(pos.count)
      for(let i=0;i<pos.count;i++) {
        const y=pos.getY(i)
        const x=(pos.getX(i)-y*sx)*scale+n*.5-.5
        const z=(pos.getZ(i)-y*sz)*scale+n*.5-.5
        if(x<0||z<0||x>=n-1||z>=n-1)continue
        const l=Math.floor(x), k=Math.floor(z), q=k*n+l
        const u=x-l,v=z-k
        const a=shade(q,y)*(1-u)+shade(q+1,y)*u
        const b=shade(q+n,y)*(1-u)+shade(q+n+1,y)*u
        cover[i]=Math.round(255*((1-v)*a+v*b))
      }
      geometry.setAttribute('obstruction',new T.BufferAttribute(cover,1,true))
    }
    return null
  }
  const texels=new Uint8Array(n*n*4)
  for(let i=0;i<heights.length;i++){
    const h=Math.max(0,Math.min(255,Math.round((heights[i]+48)*5)))
    texels[i*4]=h
    if(i%n)texels[(i-1)*4+1]=h
    if(i>=n)texels[(i-n)*4+2]=h
    if(i>n&&i%n)texels[(i-n-1)*4+3]=h
  }
  const texture=new T.DataTexture(texels,n,n)
  texture.minFilter=texture.magFilter=T.LinearFilter
  texture.needsUpdate=true
  return texture
}

// Project a soft silhouette using the actual rig's shoulder, knee, ankle
// and fin transformations. The projection is independent of the camera.
export function shadowPose(beam:T.Vector3) {
  const center=new T.Vector3(0,-100,0)
  const parts=Array.from({length:10},()=>new T.Vector4())
  const a=new T.Vector3(),b=new T.Vector3()
  const slopeX=beam.x/beam.y,slopeZ=beam.z/beam.y
  const legs:T.Object3D[]=[],arms:T.Object3D[]=[]
  let last:T.Group|undefined
  function project(point:T.Vector3,object:T.Object3D,x:number,y:number,z:number){
    point.set(x,y,z).applyMatrix4(object.matrixWorld).sub(center)
    point.x-=point.y*slopeX
    point.z-=point.y*slopeZ
  }
  function capsule(i:number){parts[i].set(a.x,a.z,b.x,b.z)}
  function update(body?:T.Group) {
    if(!body){center.set(0,-100,0);return}
    if(body!==last){
      legs.length=arms.length=0
      body.traverse(node=>{
        if(node.name==='thigh')legs.push(node)
        if(node.name==='forearm')arms.push(node)
      })
      last=body
    }
    body.updateWorldMatrix(true,true)
    center.setFromMatrixPosition(body.matrixWorld)
    project(a,body,0,.055,-.24)
    project(b,body,0,.055,.26)
    capsule(0)
    project(a,body,0,0,-.46)
    project(b,body,0,0,-.29)
    capsule(1)
    for(let i=0;i<2;i++){
      const leg=legs[i], knee=leg?.getObjectByName('calf'),ankle=knee?.getObjectByName('fin')
      if(!leg || !knee || !ankle)continue
      const j=2+4*i
      project(a,leg,0,0,0)
      project(b,knee,0,0,0)
      capsule(j)
      a.copy(b)
      project(b,ankle,0,0,0)
      capsule(j+1)
      a.copy(b)
      project(b,ankle,0,-.047,.56)
      capsule(j+2)
      project(a,body,(i?1:-1)*.19,0,-.2)
      if(arms[i])project(b,arms[i],0,0,.14)
      else project(b,body,(i?1:-1)*.26,-.22,-.44)
      capsule(j+3)
    }
  }
  return {center,parts,update}
}

export const shadows=/*glsl*/`
  #ifdef MOBILE_REEF
    varying float coverage;
  #else
    uniform sampler2D cover;
  #endif
  uniform vec3 caster;
  uniform vec4 limbs[10];

  #ifndef MOBILE_REEF
  float occlusion(ivec2 cell,float depth) {
    vec4 above=texelFetch(cover,cell,0)*51.-48.-depth;
    return dot(smoothstep(vec4(.26),vec4(1.05),above),vec4(.25));
  }

  float reefShade(vec3 world){
    vec2 uv=(world.xz-world.y*beam.xz/beam.y)/96.+.5;
    vec2 extent=vec2(textureSize(cover,0));
    vec2 pixel=clamp(uv*extent-1.,vec2(0.),extent-3.);
    ivec2 cell=ivec2(pixel);
    vec2 f=fract(pixel);
    // Filter after comparing each height so the transition stays soft
    // even at an edge between a canopy and a distant sandy bottom.
    float a=occlusion(cell,world.y);
    float b=occlusion(cell+ivec2(1,0),world.y);
    float c=occlusion(cell+ivec2(0,1),world.y);
    float d=occlusion(cell+ivec2(1,1),world.y);
    float shade=mix(mix(a,b,f.x),mix(c,d,f.x),f.y);
    return shade*(1.-smoothstep(.46,.5,max(abs(uv.x-.5),abs(uv.y-.5))));
  }

  #endif

  float diverShade(vec3 world){
    float d=caster.y-world.y;
    vec2 p=world.xz-caster.xz+d*beam.xz/beam.y;
    if (d<-.3 || d>10. || dot(p,p)>10.) return 0.;
    float penumbra=.052+.085*max(0.,d);
    float shadow=0.;
    for(int i=0;i<10;i++){
      vec4 bone=limbs[i];
      vec2 delta=bone.zw-bone.xy;
      vec2 r=p-bone.xy;
      r-=delta*clamp(dot(r,delta)/max(.0001,dot(delta,delta)),0.,1.);
      float radius=i==0?.253:i==1?.146:i==4||i==8?.108:.086;
      float w=penumbra+radius;
      float value=1.-smoothstep(0.,w*w,dot(r,r));
      shadow=max(shadow,value*min(1.,radius*2.15/w));
    }
    return shadow*smoothstep(-.25,.2,d)*(1.-smoothstep(4.,10.,d));
  }
`
