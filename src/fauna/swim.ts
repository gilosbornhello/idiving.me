import * as T from 'three'
import { water } from '../ocean/water'

// Decode wing beats and tail strokes entirely on the GPU. All animals in a
// school share one geometry, with their own phase and frequency.
const motion = {
  manta: /*glsl*/`
    float s = sign(p.x);
    float u = max(0.,abs(p.x)-.45);
    float phase = t*1.42 + 5.03 - .43*u + .41*p.z;
    float dy = u*(.19*sin(phase) + .17*sin(phase+.64))*smoothstep(0.,1.9,u);
    p.y += dy;
    p.x -= sign(p.x)*dy*dy/(2.*max(.01,u));
    n.xy = turn(s*(.48*sin(phase)-.14*u*cos(phase))*smoothstep(0.,1.7,u))*n.xy;
    float tail = max(0.,-p.z-.96);
    p.x += tail*.073*sin(t*.94-tail);
    p.y -= tail*.052*cos(t*1.17-tail);
  `,
  mola: /*glsl*/`
    float span = abs(p.y);
    float stroke = .41*sin(2.67*t-1.62*span+1.18*p.z);
    float a = smoothstep(.66,1.17,span)*sign(p.y)*stroke;
    vec2 base = vec2(0.,sign(p.y)*.66);
    p.xy = base + turn(a)*(p.xy-base);
    n.xy = turn(a)*n.xy;
    p.x += .06*sin(t*2.67)*smoothstep(.7,1.07,-p.z);
  `,
  turtle: /*glsl*/`
    float f = smoothstep(.49,.93,abs(p.x))*smoothstep(-.4,.16,p.z);
    float a = sign(p.x)*sin(t*1.67+p.z*.71)*f;
    vec2 root = vec2(sign(p.x)*.39,.06);
    p.xy = root + turn(a)*(p.xy-root);
    n.xy = turn(a)*n.xy;
    p.z += .16*f*cos(t*1.67);
  `,
  shark: /*glsl*/`
    float u = max(0.,.51-p.z);
    float a = (sin(t*2.88+1.31*p.z)-.26*cos(t*2.88))*.12*u;
    p.x += .75*a*u;
    n.xz = turn(a)*n.xz;
  `,
  fish: /*glsl*/`
    float a = seed*93. + t*(7.6+seed*1.93) + p.z*3.32;
    float u = max(0.,.39-p.z);
    p.x += .18*sin(a)*u*u;
    n.xz = turn(.35*u*sin(a))*n.xz;
  `,
}

export function swimmer(scene:T.Scene, model:keyof typeof motion, geometry:T.BufferGeometry, count:number) {
  // Visible instances are packed each frame. Keep the original school index
  // separate so an animal's pigmentation and tail phase never change on cull.
  const ids=new T.InstancedBufferAttribute(new Float32Array(count),1).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('member',ids)
  geometry.computeBoundingSphere()
  const bounds=geometry.boundingSphere!
  const radius=bounds.radius+bounds.center.length()+.25
  const sphere=new T.Sphere()
  const material = new T.ShaderMaterial({
    side:T.DoubleSide,
    vertexColors:true,
    uniforms:scene.userData.water,
    vertexShader:/*glsl*/`
      uniform float t;
      attribute float member;
      varying vec3 pos, norm, tint;
      mat2 turn(float a) { return mat2(cos(a),sin(a),-sin(a),cos(a)); }
      void main() {
        vec3 p = position;
        vec3 n = normal;
        float seed = fract(member*.61803);
        ${motion[model]}
        pos = (instanceMatrix*vec4(p,1.)).xyz;
        norm = mat3(instanceMatrix)*n;
        tint = color * (.95+.21*seed);
        gl_Position = projectionMatrix*viewMatrix*vec4(pos,1.);
      }
    `,
    fragmentShader:/*glsl*/`
      varying vec3 pos, norm, tint;
      ${water}
      void main() {
        vec3 v = pos-cameraPosition;
        float dist = length(v);
        vec3 dir = normalize(v);
        vec3 n = normalize(norm)*(gl_FrontFacing?1.:-1.);
        float flicker=causticLight(pos);
        vec3 l = beam;
        float direct = max(0.,dot(n,l));
        float spec = pow(max(0.,dot(n,normalize(l-dir))),25.);
        float rim = pow(max(0.,1.-abs(dot(n,dir))),3.);
        vec3 light = vec3(.58,.85,1.)*(.62+.29*n.y) + vec3(1.,1.15,1.12)*direct*(.14+.86*flicker);
        vec3 c = tint*light + vec3(.46,.77,.84)*(.33*spec+.13*rim);
        c *= daylight * exp(vec3(.066,.026,.012)*(pos.y+4.));
        float a = dist*density;
        vec3 trans = exp(-a*(vec3(.57,.28,.18) + a*.79));
        gl_FragColor=vec4(c*trans+scatter(dir)*(1.-trans),1.);
        #include <colorspace_fragment>
      }
    `
  })
  const mesh = new T.InstancedMesh(geometry,material,count)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  scene.add(mesh)
  let visible=0
  return {
    add(pose:T.Object3D,member:number,frustum:T.Frustum){
      sphere.set(pose.position,radius*pose.scale.x)
      if(!frustum.intersectsSphere(sphere))return
      pose.updateMatrix()
      ids.setX(visible,member)
      mesh.setMatrixAt(visible++,pose.matrix)
    },
    flush(){
      mesh.count=visible
      mesh.visible=visible>0
      if(visible){
        mesh.instanceMatrix.needsUpdate=true
        ids.needsUpdate=true
      }
      visible=0
    }
  }
}
