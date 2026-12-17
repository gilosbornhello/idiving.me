import * as THREE from 'three'

// A burst of air leaves the regulator and continues to rise in world space.
export function exhalation(scene:THREE.Scene) {
  const material=new THREE.ShaderMaterial({
    transparent:true, depthWrite:false,
    vertexShader:`
      varying vec3 n;
      void main(){
        n=normalize(normalMatrix*mat3(instanceMatrix)*normal);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 n;
      void main(){
        vec3 N=normalize(n);
        float edge=pow(1.-abs(N.z),1.8);
        float spot=pow(max(dot(N,normalize(vec3(.34,.65,.64))),0.),40.);
        float sky=smoothstep(.25,.86,N.y);
        gl_FragColor=vec4(mix(vec3(.4,.84,1.),vec3(1.),spot+sky*.55),.035+edge*.68+sky*.29+spot*.76);
      }`
  })
  const count=50
  const mesh=new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,6),material,count)
  mesh.frustumCulled=false
  mesh.renderOrder=20
  scene.add(mesh)
  const p=new THREE.Object3D()
  const bubbles=Array.from({length:count},(_,i)=>({
    start:(i/count)*2.05+.16+Math.random()*.046,
    point:new THREE.Vector3(), last:-1, radius:.002+Math.random()**3*.013, speed:.48+Math.random()*.32,
  }))
  let lastClosed=-1
  return (time:number,body:THREE.Group,ccr:boolean)=>{
    if(ccr)lastClosed=time
    let visible=0
    for(let i=0;i<count;i++){
      const b=bubbles[i]
      const cycle=Math.floor((time-b.start)/5)
      if(cycle<0)continue
      const age=time-b.start-cycle*5
      if(age>2.4)continue
      if(cycle!==b.last){
        // Old bubbles can finish rising after a rig change, but emissions
        // skipped while on the loop must never be replayed on open circuit.
        if(b.start+cycle*5<=lastClosed)continue
        b.last=cycle
        const side=(i+cycle)%2===0?-1:1
        b.point.set(side*(.085+Math.random()*.04),-.014,-.531)
        b.point.applyQuaternion(body.quaternion).add(body.position)
      }
      p.position.copy(b.point)
      p.position.y+=age*b.speed
      if(p.position.y>0)continue
      const drift=Math.min(1,age*3)
      p.position.x+=drift*(.035*Math.sin(i+age*9)+((i+cycle)%2===0?-.075:.075))
      p.position.z+=drift*.04*Math.sin(age*5+i)
      const r=b.radius*(1.28+.17*drift)*Math.min(1,(2.4-age)*2)
      p.scale.set(r,r*(.92-.13*drift+.12*Math.sin(time*15+i)),r)
      p.updateMatrix()
      mesh.setMatrixAt(visible++,p.matrix)
    }
    mesh.count=visible
    mesh.visible=visible>0
    mesh.instanceMatrix.needsUpdate=true
  }
}
