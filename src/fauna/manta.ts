import { Color } from 'three'
import { Skin, mix, smooth, tau } from './model'

function leading(x: number) {
  return 1.18 - .43 * x - .055*x*x + .135 * Math.sin(Math.min(1,x/.8)*Math.PI)
}
function lip(x: number) {
  return .125 * Math.sqrt(Math.max(0,1-(x/.51)**2))
}
function arch(x: number) {
  return .07 * Math.sin(x*1.45) + .07 * x*x
}

export function manta(mobile=false) {
  const ray = new Skin(mobile ? .6 : 1)
  const back = new Color(0x101d2a), belly = new Color(0xf2f4ea), slate = new Color(0x324764)
  const spots = Array.from({length:73},(_,i)=>({
    x:Math.sin(471*i)*.58, z:Math.sin(31*i)*.5-.42, r:(1+Math.sin(i*23))*.026+.012
  }))
  // Flat, swept pectoral fins blend continuously into a thick central disc.
  for (const side of [1,-1]) {
    ray.patch(172,60,(u,v)=>{
      const x = (2*u-1)*3.57, r=Math.abs(x), w=r/3.57
      const nose = leading(r)
      const tail = -1.39 + .74*Math.sin(w*Math.PI*.86)
      const t=(1-Math.cos(Math.PI*v))*.5
      const z = mix(nose,tail,t)
      const bellyRadius = .25*Math.exp(-r*r*1.78) + .083*(1-w)
      const y = arch(r)*.29 + side*(bellyRadius*Math.sin(Math.PI*v)*(1.23-.72*t) + lip(r)*(1-t)**6)
      const c = (side===1?back:belly).clone()
      const fleck=Math.sin(293*x+z*26)*Math.sin(z*394+x*25)
      if (side===1) {
        const stripe = z-.68+.39*r+.022*fleck
        const shoulder = smooth(.26,.5,r)*smooth(1.9,.84,r)*smooth(.25,.03,Math.abs(stripe))
        c.lerp(slate,.68*(1-t)).lerp(belly,shoulder*.89)
        if (t>.95) c.lerp(slate,.75)
      } else {
        const edge=smooth(.75,.91,t+.06*fleck)*smooth(.35,1.6,r)
        c.lerp(back,Math.max(edge,smooth(2.15,3.3,r),smooth(.86,.98,1-t)*smooth(.49,.76,r)))
        if (r<.69 && spots.some(s=>(x-s.x)**2+(z-s.z)**2<s.r*s.r)) c.lerp(back,.98)
      }
      c.multiplyScalar(1+.058*fleck)
      return [x,y,z,c]
    })
  }
  // Recessed mouth, with two rolled cephalic lobes and five gill slits per side.
  ray.patch(40,12,(u,v)=>{
    const x=(2*u-1)*.51
    return [x,.29*arch(Math.abs(x))+lip(x)*(v*2-1),leading(Math.abs(x))-.25*Math.sin(v*Math.PI),0x070e1d]
  })
  for (const s of [-1,1]) {
    ray.patch(24,30,(u,v)=>{
      const angle = (u-.43)*tau*.78
      const r=.156*(1-v**4)+.013
      const x=.55+.06*Math.sin(v*4)+r*Math.sin(angle)
      const y=-.032+.16*v*v+r*Math.cos(angle)
      return [s*x,y,.78+v*.824+.05*Math.cos(angle),u>.12 && u<.68?0x172837:0xd3dacc]
    })
    ray.oval([s*.71,.025,.88],[.148,.131,.143],0x233143)
    ray.oval([s*.809,.022,.955],[.07,.078,.089],0x9a9984)
    ray.oval([s*.835,.022,.971],[.062,.06,.068],0x060e17)
    ray.oval([s*.876,.05,.986],[.011,.014,.016],0xe1eff0)
    for (let i=0;i<5;i++) {
      ray.patch(15,4,(u,v)=>{
        const x=.16+u*(.48-.035*i), z=.62-.145*i-.055*Math.sin(u*2.8)+.027*v
        const t=(leading(x)-z)/(leading(x)+1.39-.74*Math.sin(x/3.57*Math.PI*.86))
        const y=arch(x)*.29-(.25*Math.exp(-x*x*1.78)+.083*(1-x/3.57))*2*Math.sqrt(t*(1-t))*(1.23-.72*t)-lip(x)*(1-t)**6
        return [s*x,y-.004,z,v<.7?0x465668:0x9babb0]
      })
    }
    ray.fin([s*.14,0,-.96],[s*.4,-.06,-1.56],.46,.035,.055,0x223044)
  }
  ray.fin([0,.025,-.87],[0,.37,-1.32],.59,.072,.092,0x1e3040,.09)
  ray.patch(10,42,(u,v)=>{
    const r=.045*(1-v)**2+.009
    return [r*Math.cos(u*tau),-.062*v+r*Math.sin(u*tau),-1.18-v*2.78,0x122233]
  })
  return ray.geometry()
}
