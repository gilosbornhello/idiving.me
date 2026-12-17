import * as T from 'three'
import type { Habitat } from './habitat'
import { bakeCover, shadowPose, shadows } from './shadows'

// Tileable surface slopes, focused sunlight and silt in the four channels.
// Splat refracted samples on a plane to bake the bright folds of a caustic.
function bakeWaves() {
  const n = 256, tau = Math.PI * 2
  const pixel = new Uint8Array(n * n * 4)
  const light = new Float32Array(n * n)
  const at = (x: number, y: number) => (x & 255) + (y & 255) * n
  // A periodic fractal height field occupies the alpha channel.
  const hash = (x:number,y:number)=>{
    let h = Math.imul(at(x,y),0x7feb352d)
    h = Math.imul(h^(h>>>15),0x846ca68b)
    return ((h^(h>>>16))>>>0)/4294967296-.5
  }
  const grit = (i:number,j:number)=>{
    let value=.5, gain=.58
    for(let w=32;w>=1;w>>=1) {
      const x=i&-w,y=j&-w
      const u=(i-x)/w, v=(j-y)/w
      const a=hash(x,y)*(1-u)+hash(x+w,y)*u
      const b=hash(x,y+w)*(1-u)+hash(x+w,y+w)*u
      value+=(a*(1-v)+b*v)*gain
      gain*=.78
    }
    return Math.max(0,Math.min(255,value*255))
  }
  for (let j = 0; j < n; j++) {
    const v = j * tau / n
    for (let i = 0; i < n; i++) {
      const u = i * tau / n
      const x = u + .13*Math.sin(2*v+u) + .08*Math.sin(4*u-3*v)
      const y = v + .09*Math.sin(2*v-4*u) + .05*Math.sin(6*v+u)
      const hx = .55*Math.cos(x*4-y) + .28*Math.cos(6*y+5*x) + .16*Math.sin(9*x-10*y)
      const hy = .56*Math.sin(y*5+x) + .3*Math.sin(4*y-7*x) + .14*Math.cos(10*y+8*x)
      const k = 4*at(i,j)
      pixel[k] = (hx+1)*127.5
      pixel[k+1] = (hy+1)*127.5
      pixel[k+3] = grit(i,j)
      const a = i+hx*13, b = j+hy*12
      const l = Math.floor(a), m = Math.floor(b)
      for (let dy=0;dy<=1;dy++) for (let dx=0;dx<=1;dx++)
        light[at(l+dx,m+dy)] += (1-Math.abs(a-l-dx))*(1-Math.abs(b-m-dy))
    }
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = at(i,j)
    const lum = light[k] * 4 + light[at(i-1,j)] + light[at(i+1,j)] + light[at(i,j-1)] + light[at(i,j+1)]
    pixel[k*4+2] = Math.min(255, Math.max(0, lum-5)*7)
  }
  return pixel
}

// Reuse the immutable 256 KiB map across dives. Each scene still owns its
// texture object and can free it as soon as its WebGL context is released.
let wavePixels: ReturnType<typeof bakeWaves> | undefined
function waveField() {
  const tex = new T.DataTexture(wavePixels ??= bakeWaves(),256,256)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipMapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}

// Project the refracted sunlight in world space so a single moving caustic
// sweeps across the seabed, the animals and the diver without a phase jump.
export const caustics = /*glsl*/`
  uniform float t;
  uniform sampler2D waves;
  uniform vec3 beam;

  float causticLight(vec3 world){
    float depth=max(0.,-world.y);
    vec2 surface=world.xz-world.y*beam.xz/beam.y;
    vec2 uv=surface*.113;
    vec2 flow=texture2D(waves,uv*.43+vec2(.013,-.009)*t).rg-.5;
    float bend=.053+.004*min(depth,20.);
    float ripple=texture2D(waves,uv+flow*bend+vec2(.008,-.017)*t).b;
    vec2 crossWave=mat2(.62,-.78,.78,.62)*uv;
    float fine=texture2D(waves,1.57*crossWave-flow*.073+vec2(.018,.011)*t).b;
    float intensity=.71*ripple+.48*fine;
    return 1.+(1.-smoothstep(5.,29.,depth))*(1.93*intensity-.245);
  }
`

export const water = /*glsl*/`
  ${caustics}
  uniform float density, daylight;
  uniform vec3 blue;
  uniform vec3 sun, rightAxis, downAxis;

  // The shafts share the same wave field as the surface. Project the
  // diver's position back up the light path so they drift as the lens moves.
  vec3 scatter(vec3 v) {
    float a = max(0.,dot(v,sun));
    float h = smoothstep(-.78,.82,v.y);
    vec3 c = blue * (.082+1.34*h);
    float lateral=dot(v,rightAxis);
    float axial=dot(v,downAxis);
    float q=atan(lateral,axial+.0001)*.477464829;
    vec2 origin=(cameraPosition.xz-cameraPosition.y*beam.xz/beam.y)*.014;
    vec2 drift=origin+vec2(.006,.012)*t;
    vec4 swell=textureLod(waves,drift+vec2(q,.061*axial),.55);
    float k=q+.014*(swell.g-.5)+.016*axial;
    vec4 lace=textureLod(waves,vec2(k*3.,.018*axial)+origin*1.7+vec2(-.008,.013)*t,1.);
    float shaft=max(0.,.78*swell.r+.37*lace.g+.17*lace.a-.12);
    float a3=a*a*a;
    float attenuation=1.-.73*smoothstep(7.,34.,-cameraPosition.y);
    float beams=(.51*shaft*shaft*shaft+.074*lace.b)*a3*attenuation*smoothstep(0.,.056,abs(axial)+abs(lateral));
    vec3 glow=vec3(.036,.85,1.)*(.155*a3*a3+beams);
    glow+=vec3(.1,.72,.84)*(.27*pow(a,28.)+.48*pow(a,130.))*attenuation;
    return (c+glow)*daylight;
  }
`

const skyFs = /*glsl*/`
  varying vec3 ray;
  ${water}
  void main() {
    vec3 v=normalize(ray);
    vec3 c=scatter(v);
    if(v.y>.006){
      float d=-cameraPosition.y/v.y;
      vec2 p=(cameraPosition.xz+v.xz*d)*.095;
      mat2 spin=mat2(.61,.79,-.79,.61);
      vec4 swell=texture2D(waves,p*.38+vec2(.004,.013)*t);
      vec2 a=swell.rg-.5;
      vec4 wave=texture2D(waves,spin*p+.156*a+vec2(.011,-.029)*t);
      vec2 b=wave.rg-.5;
      vec4 chop=texture2D(waves,p*2.93+.19*b+vec2(-.018,.06)*t);
      vec2 g=.62*a+.44*b+.22*(chop.rg-.5);
      vec3 normal=normalize(vec3(-g.x,1.,-g.y));
      float incidence=clamp(dot(v,normal),0.,1.);
      // A moving transmission boundary replaces a flat bright ceiling.
      float window=smoothstep(.53,.76,incidence);
      float facing=max(dot(v,sun),0.);
      float sky=.14+.56*pow(facing,4.);
      float glint=max(0.,dot(normalize(v+vec3(g.x*.89,g.y*.71,0.)),sun));
      vec3 glints=vec3(1.,.97,.82)*(1.44*pow(glint,166.)+.064*chop.b);
      vec3 reflected=c*(.44+.26*wave.a+.48*incidence)+daylight*vec3(.016,.128,.16)*smoothstep(.14,.73,incidence);
      vec3 transmitted=vec3(.085,.79,1.)*sky*(.67+.48*swell.a+.55*wave.b+.27*chop.a);
      vec3 surface=reflected+daylight*(transmitted*window+glints);
      float trans=smoothstep(.022,.287,v.y)*exp(-d*density*.56);
      c=mix(c,surface,trans);
    }
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }
`

const reefFs = /*glsl*/`
  varying vec3 p, tint, n;
  varying float substrate;
  #ifdef MOBILE_REEF
    varying vec3 waterWeight;
  #endif
  ${water}
  ${shadows}
  void main(){
    vec3 normal = normalize(n);
    vec2 uv = p.xz+vec2(.78,1.13)*p.y;
    vec4 noise = texture2D(waves,uv*.28);
    vec4 fine = texture2D(waves,uv*1.75);
    vec3 albedo=tint;
    if(substrate>1.5) {
      // Blend three projections so vertical walls cannot stretch the grain.
      vec3 w=abs(normal); w*=w; w/=max(.001,w.x+w.y+w.z);
      vec4 lichen = texture2D(waves,p.zy*.65)*w.x
                  + texture2D(waves,p.xz*.65)*w.y
                  + texture2D(waves,p.xy*.65)*w.z;
      #ifdef MOBILE_REEF
        float bumps=texture2D(waves,p.zy*1.9-p.x*.43).a+lichen.g-1.;
      #else
        float bumps=texture2D(waves,p.xy*2.6+p.z*.25).a
                   +texture2D(waves,p.zy*1.9-p.x*.43).a-1.;
      #endif
      float moss=smoothstep(.24,.85,lichen.a+bumps*.21);
      albedo = mix(albedo,albedo*vec3(.71,1.24,1.03),moss);
      albedo *= .38+.52*lichen.a+.16*lichen.b+.28*bumps;
      normal = normalize(normal+.64*vec3(lichen.a-.5,bumps,lichen.r-.5));
    } else if(substrate>.5){
      float ripple = sin(p.z*19.+p.x*6.+noise.r*3.+sin(2.*p.x));
      albedo *= .86+.064*ripple+.26*fine.a;
    } else {
      albedo *= .59+.46*noise.a+.53*fine.a+.26*fine.b;
      albedo *= vec3(1.34,1.01,.9);
    }
    #ifdef MOBILE_REEF
      float shade=coverage;
    #else
      float shade=reefShade(p);
    #endif
    float diver=diverShade(p);
    float exposure=(1.-.92*shade)*(1.-.91*diver);
    float direct=max(0.,dot(normal,beam));
    // Bounce light stays blue in rock crevices. The projected caustic affects
    // only unoccluded direct light, fading smoothly toward the drop-off.
    vec3 ambient=vec3(.64,.87,1.23)*(.32+.205*normal.y);
    ambient*=1.-.39*shade-.35*diver;
    vec3 key=vec3(1.15,1.23,1.26)*direct*exposure*(.17+.94*causticLight(p));
    vec3 c=albedo*(ambient+key)*vec3(.96,1.,1.12);
    #ifdef MOBILE_REEF
      c += scatter(normalize(p-cameraPosition))*waterWeight;
    #else
      vec3 v = p-cameraPosition;
      float dist = length(v);
      vec3 fog = scatter(v/max(.01,dist));
      float a = dist*density;
      vec3 trans = exp(-a*(vec3(1.08,.39,.23) + a*.75));
      c *= daylight * exp(vec3(.084,.033,.014)*(p.y+5.));
      c = c*trans + fog*(1.-trans);
    #endif
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }
`

function dust(mobile:boolean) {
  const size = mobile ? 800 : 2300
  const points = new Float32Array(size*3)
  for (let i=0; i < points.length; i++) points[i] = (Math.random()-.5)*28
  const geo = new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(points,3))
  const cloud = new T.Points(geo,new T.ShaderMaterial({
    vertexShader: /*glsl*/`
      varying float alpha;
      uniform float t;
      void main(){
        vec3 pos = position+vec3(.26*sin(position.z+t*.29)+.06*t, .09*t, .24*cos(position.y+.17*t));
        vec3 v=mod(pos-cameraPosition+14.,28.)-14.;
        float d=length(v);
        alpha = (.22+.16*sin(position.x*31.))*(1.-smoothstep(3.,14.,d))*smoothstep(.3,1.5,d);
        gl_Position=projectionMatrix*viewMatrix*vec4(v+cameraPosition,1.);
        gl_PointSize=clamp(9./max(.1,d),1.,5.);
      }`,
    fragmentShader: /*glsl*/`
      varying float alpha;
      void main(){
        float a=1.-smoothstep(.16,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(.72,.94,1.,alpha*a);
      }`,
    blending:T.AdditiveBlending, depthWrite:false, transparent:true, uniforms:{t:{value:0}}
  }))
  cloud.frustumCulled=false
  return cloud
}

export function sea(scene:T.Scene, visibility:number, mobile:boolean, habitat:Habitat) {
  const fog = new T.FogExp2(0x065978,.046)
  scene.fog = fog
  const [x,y]=habitat.sky
  const sun=new T.Vector3(x,y,-Math.sqrt(1-x*x-y*y))
  const rightAxis=new T.Vector3(-sun.z,0,sun.x).normalize()
  const beam=sun.clone().add(new T.Vector3(0,1.2,0)).normalize()
  const pose=shadowPose(beam)
  const uniforms = {
    caster:{value:pose.center},limbs:{value:pose.parts},cover:{value:null as T.DataTexture|null},
    beam:{value:beam}, sun:{value:sun}, rightAxis:{value:rightAxis},
    downAxis:{value:new T.Vector3().crossVectors(sun,rightAxis)},
    t:{value:0}, density:{value:fog.density}, daylight:{value:1},
    blue:{value:new T.Color(habitat.water)}, waves:{value:waveField()}
  }
  scene.userData.water = uniforms
  const sky = new T.Mesh(new T.BoxGeometry(2,2,2), new T.ShaderMaterial({
    side:T.BackSide,
    depthWrite:false,
    uniforms,
    vertexShader:/*glsl*/`
      varying vec3 ray;
      void main(){
        ray = position;
        vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=clip.xyww;
      }`,
    fragmentShader:skyFs
  }))
  sky.frustumCulled=false
  sky.renderOrder=10
  const reefMaterial = new T.ShaderMaterial({
    defines:mobile ? { MOBILE_REEF: 1 } : {},
    uniforms, side:T.DoubleSide,
    vertexShader:/*glsl*/`
      #ifdef MOBILE_REEF
        uniform float density, daylight;
        varying vec3 waterWeight;
        attribute vec4 shade;
        attribute float obstruction;
        varying float coverage;
      #else
        attribute vec3 shade;
        attribute float sand;
      #endif
      varying vec3 p, tint, n;
      varying float substrate;
      void main(){
        p=position;
        n=normal;
        #ifdef MOBILE_REEF
          // Interpolate broad color attenuation. Keep light shafts and
          // caustics per pixel to avoid seams against the open ocean.
          float a = length(p-cameraPosition)*density;
          vec3 trans = exp(-a*(vec3(1.08,.39,.23) + a*.75));
          waterWeight = 1.-trans;
          tint = 2.*shade.rgb*shade.rgb*daylight*exp(vec3(.084,.033,.014)*(p.y+5.))*trans;
          substrate = shade.a*255.;
          coverage = obstruction;
        #else
          tint=shade;
          substrate=sand;
        #endif
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:reefFs
  })
  const motes = dust(mobile)
  const hemi = new T.HemisphereLight(0xb9faff,0x527798,2.05)
  const sunlight = new T.DirectionalLight(0xfffbe5,2.5)
  sunlight.position.copy(beam)
  scene.add(hemi,sunlight,sky,motes)
  const density = 1/(13+Math.min(40,visibility)*.52)
  return {
    reefMaterial,
    bake(geometry:T.BufferGeometry[]){
      const cover=bakeCover(geometry,beam,mobile)
      if(!cover)return
      uniforms.cover.value=cover
      function freeCover(){
        reefMaterial.removeEventListener('dispose',freeCover)
        cover?.dispose()
      }
      reefMaterial.addEventListener('dispose',freeCover)
    },
    update(time:number,camera:T.PerspectiveCamera,body?:T.Group){
      pose.update(body)
      const d = Math.max(0,-camera.position.y-5)
      const light = Math.exp(-.048*d)
      motes.material.uniforms.t.value = uniforms.t.value = time
      uniforms.daylight.value = light
      fog.density = uniforms.density.value = density*(1+.013*d)
      fog.color.copy(uniforms.blue.value).multiplyScalar(.81*light)
      hemi.intensity = 2.05*light
      sunlight.intensity = 2.5*light
    }
  }
}
