import { Color } from 'three'
import { Skin, tau, smooth } from './model'

const gold = new Color(0xe2c179), olive = new Color(0x58472a)
function scales(x:number,y:number) {
  const a = Math.floor(y), b = x+.5*(a%2)
  const r = Math.hypot(b-Math.floor(b)-.5, y-a-.5)
  return olive.clone().lerp(gold, .28*Math.sin(a*44+Math.floor(b)*35)+.16+smooth(.34,.54,r))
}

export function turtle(mobile=false) {
  const body = new Skin(mobile ? .6 : 1)
  // Carapace: a row of vertebrals, paired costals and marginal scutes.
  body.patch(176,72,(u,v)=>{
    const t=u*tau, r=Math.sin(v*Math.PI/2)
    const X=r*Math.sin(t), Z=r*Math.cos(t), x=Math.abs(X)
    const a = Z*2.9 + (x>.28?.5:0)
    const dist=Math.abs(a-Math.round(a))
    const w=.44-x
    const seam = Math.min(Math.abs(.19+.22*dist-x),
      .5-dist+Math.max(0,1.1*w-.03)*smooth(.29,.15,x),Math.abs(r-.91))
    const grain = Math.cos(12*dist+8*Math.sin(t*11)+r*34)
    const edge = Math.sin(11*t)
    const cut = r>.91 ? Math.abs(edge)*.11 : seam
    const color=olive.clone().lerp(gold,r>.91?.6:.26+grain*.12+Math.sin(Math.round(a)*63)*.08)
    color.lerp(new Color(0x271d0f), 1-smooth(0,.028,cut))
    color.lerp(gold,smooth(.97,1,r))
    const k=1+smooth(.92,1,r)*edge*.009
    return [.63*X*(1+Z*.18)*k,.065+.356*Math.cos(v*Math.PI*.5)+.019*smooth(0,.042,cut),.83*Z*k,color]
  })
  body.oval([0,.04,0],[.61,.194,.79],0xe4c484,36)
  body.oval([0,.066,.72],[.182,.172,.36],0xc49965,20)
  body.patch(72,44,(u,v)=>{
    const t=tau*u, a=Math.PI*(v-.5), f=Math.cos(a), y=Math.cos(t)*f
    return [.205*Math.sin(t)*f,.122+.187*y,.999+.275*Math.sin(a),y<-.25?0xe6d294:scales(u*16,v*8)]
  })
  body.oval([0,.065,1.206],[.11,.058,.083],0xd9b882)
  for (const s of [-1,1]) {
    body.oval([s*.158,.16,1.131],[.049,.049,.052],0xe0b66c)
    body.oval([s*.172,.162,1.137],[.038,.045,.046],0x1a110b)
    body.oval([s*.184,.173,1.17],[.013,.012,.012],0xedffff)
    body.patch(46,30,(u,v)=>{
      const chord=(.155+.102*Math.sin(u*Math.PI))*Math.sqrt(1-u**3)
      return [s*(.285+u*.955),.055+.073*Math.sin(u*3)+.067*(1-u)*Math.sin(v*tau),
        .565+.19*Math.sin(u*3.68)-.24*u+chord*Math.cos(v*tau),
        v>.5?0xe1c891:scales(u*11,v*15)]
    })
    body.patch(18,22,(u,v)=>{
      const w=Math.sin(u*Math.PI)
      return [s*(.229+u*.24+.161*w*Math.cos(v*tau)),.003-.066*u+.056*w*Math.sin(v*tau),-.46-.54*u,scales(u*6,v*8)]
    })
  }
  return body.geometry()
}
