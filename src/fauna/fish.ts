import { Color } from 'three'
import { Skin, mix, smooth, tau } from './model'

export type Fish = 'jack'|'anthias'|'bannerfish'|'tang'

export function fish(kind:Fish,slim=false,mobile=false) {
  const body=new Skin(mobile ? .6 : 1)
  const jack=kind==='jack', banner=kind==='bannerfish', tang=kind==='tang'
  const h=slim?.075:jack?.123:banner?.298:tang?.245:.161
  const main=jack?0x788d9c:banner?0xffefcd:tang?0x1978c8:0xff7803
  const accent=jack?0x344a5a:banner?0x171829:tang?0x1a1c4e:0xdb2810
  const tail=jack?0x889998:banner?0xffb500:tang?0xfbef27:0xff9612
  const width = slim?.052:banner?.067:.095
  const n=jack?10:banner?34:16
  body.patch(n,banner?22:10,(u,v)=>{
    const t=.5-.5*Math.cos(Math.PI*u)
    const r=Math.sin(Math.PI*u)*(.63+.58*t)+.19*(1-t)**4
    const b=Math.cos(tau*v)
    const color=new Color(main)
    if (banner) {
      const band=Math.min(Math.abs(t-.31+b*.065),Math.abs(t-.74+b*.14))
      color.lerp(new Color(accent),smooth(.155,.115,band))
      if (t<.19) color.set(tail)
    } else if (tang) {
      if ((Math.hypot((t-.4)*2.7,b-.45)<.66 && Math.hypot((t-.38)*4,b-.43)>.35) || b>.8)
        color.set(accent)
    } else {
      color.lerp(new Color(jack?0xe2f2f5:0xffc485),smooth(.44,-.31,b))
      if (b>.74) color.lerp(new Color(accent),.45)
      if (jack && Math.abs(b-.05)<.11) color.set(0xc5e3ea)
    }
    if (slim && b>.12 && b<.66) color.lerp(new Color(accent),smooth(.2,.8,Math.sin(t*42)))
    return [width*r*Math.sin(v*tau),h*r*b,t-.42+(slim?.124*t*t*t:0),color]
  })
  body.fin([0,h*.75,.17],[0,banner?.58:h*1.37,banner?-.114:.015],.47,.045,.016,banner?0xfef8dd:accent,.02,3)
  body.fin([0,-h*.65,.14],[0,-h*1.05,-.14],.39,.06,.012,main,0,2)
  for (const s of [-1,1]) {
    body.fin([0,0,-.345],[0,s*(slim?.14:jack?.2:.151),-.576],.119,.019,.018,tail,.023,3)
    body.fin([s*width*.75,0,.19],[s*(slim?.127:.202),-.057,-.021],.091,.015,.009,tail,0,2)
    const eye=slim?.434:.365
    body.oval([s*width*.808,h*.19,eye],[.022,.031,.034],0x141112,6)
    if(!jack)body.oval([s*(width*.808+.016),h*.19+.012,eye+.01],[.008,.012,.01],0xf7ffff,6)
  }
  return body.geometry()
}

export type Shark='reef'|'thresher'|'whale'
export function shark(kind:Shark) {
  const whale=kind==='whale', thresher=kind==='thresher'
  const fish=new Skin()
  const top=whale?0x344e57:0x6f8592
  const belly=new Color(0xe6e6db)
  function radius(u:number) {
    const r=.057*(1-u)+.23*Math.sin(Math.PI*(u**1.2))**.81
    if (!whale) return r
    const brow=.29*Math.sqrt(Math.max(0,1-((u-.61)/.39)**4))
    return mix(r*1.31,brow,smooth(.56,.83,u))
  }
  function width(u:number) {
    return radius(u) * (.7+smooth(.5,1,u)*(whale?.48:.47))
  }
  fish.patch(whale?100:52,whale?68:40,(u,v)=>{
    const a=v*tau, b=Math.cos(a), depth=radius(u), z=mix(-1.68,1.72,u)
    const y=depth*b*(1-.36*smooth(.78,1,u))
    const c=new Color(top).lerp(belly,smooth(-.19,-.44,b+.08*Math.cos(u*12)))
    if (whale && b>-.4) {
      const scale=Math.cos(u*146+.34*Math.cos(v*167))*Math.cos(v*114)
      if (scale>.47) c.lerp(belly,.68)
    }
    return [width(u)*Math.sin(a),y,z,c]
  })
  const tip=thresher?0x657789:whale?0x334557:0x1e2534
  fish.fin([0,.223,.35],[0,.737,-.124],.76,.08,.062,top,.145,12,tip)
  fish.fin([0,.08,-1.121],[0,.193,-1.248],.22,.029,.034,top,.03)
  fish.fin([0,0,-1.496],[0,thresher?1.31:.605,thresher?-3.22:-2.15],.321,.051,.041,top,.099,14,tip)
  fish.fin([0,0,-1.499],[0,-.348,-1.999],.267,.036,.036,top,.061,14,tip)
  for (const s of [-1,1]) {
    fish.fin([.143*s,-.07,.622],[s*.942,-.325,-.067],.553,.054,.06,top,.078,12,tip)
    fish.fin([.05*s,-.06,-.73],[s*.27,-.176,-.951],.214,.051,.043,top)
    for (let i=0;i<5;i++) {
      fish.patch(2,10,(u,v)=>{
        const a=1.12+v*.83, z=.668+i*.054-.062*Math.sin(v*Math.PI)+.019*u
        const t=(z+1.68)/3.4
        return [s*(width(t)*Math.sin(a)+.004),Math.cos(a)*radius(t),z,0x384652]
      })
    }
    const x=width(.87)
    fish.oval([s*x,.027,1.278],[.036,.049,.052],0x3f5362)
    fish.oval([s*(x+.012),.027,1.285],[.04,.041,.04],0x080c17)
    fish.oval([s*(x+.043),.036,1.291],[.011,.011,.011],0xeeffff)
    fish.patch(14,2,(u,v)=>{
      const t=.85+.127*u, a=2.03+.19*Math.sin(u*Math.PI)+.077*v
      return [s*(width(t)*Math.sin(a)+.003),radius(t)*Math.cos(a)*(1-.36*smooth(.78,1,t)),3.4*t-1.68,0x212934]
    })
  }
  return fish.geometry()
}
