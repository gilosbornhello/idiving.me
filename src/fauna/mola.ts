import { Color } from 'three'
import { Skin, smooth, tau } from './model'

// Ocean sunfish swim by sculling their long opposed fins. The little scalloped
// rudder behind them is the clavus, in place of a conventional forked tail.
export function mola(mobile=false) {
  const body = new Skin(mobile ? .6 : 1)
  const pale = new Color(0xd2d9d3), dark = new Color(0x364b5a)
  const blue = new Color(0x8aa1ae)
  body.patch(126,100,(u,v)=>{
    const a=tau*v
    const z=1.12-1.97*u
    const r=Math.sqrt(1-(.999-1.48*u)**2)
    const y=.77*r*Math.cos(a)+.17*(1-u)**3
    const rear=smooth(.78,1,u)
    const striae=Math.sin(y*65+z*4+Math.sin(z*7)*.7)
    const x=.306*r*Math.sin(a)*(1-.7*rear+.008*striae)*(1-smooth(.975,1,u))
    const spots=Math.sin(z*23+y*6)*Math.sin(y*17+z*8)+.6*Math.cos(57*y+39*z)
    const tint=blue.clone().lerp(dark,smooth(.1,.65,y)).lerp(pale,smooth(-.21,-.57,y))
    tint.lerp(dark,.65*rear).lerp(pale,.36*smooth(.57,1.29,spots))
    tint.multiplyScalar(.95+.072*striae+.074*Math.sin(z*586+19*y))
    return [x,y,z,tint]
  })
  body.patch(90,22,(u,v)=>{
    const h=u*2-1, lobe=.5+.5*Math.cos(h*31)
    const r=Math.sqrt(1-h*h)
    const z=-.764-(.27+.055*lobe)*r*(1-Math.cos(tau*v))*.5
    const color=dark.clone().lerp(blue,.37+.2*lobe).lerp(pale,.32*smooth(-.72,-1,Math.cos(tau*v)))
    return [r*.143*Math.sin(v*tau),.69*h,z,color]
  })
  for (const side of [-1,1]) {
    body.patch(44,32,(u,v)=>{
      const a=tau*v, w=Math.sqrt(1-u**2)*(1-.39*u)
      const center=-.48-.38*u+.09*Math.sin(u*3.14)
      const z=center+.31*w*Math.cos(a)
      const tint=blue.clone().lerp(dark,.26+.41*u+.155*Math.sin(40*a))
      return [.062*w*Math.sin(a),side*(.533+u*.958),z,tint]
    })
    body.patch(22,16,(u,v)=>{
      const r=.045+.095*Math.sin(u*2.46)
      const x=side*(.29+.181*u+.034*Math.sin(v*tau)*(1-u))
      const y=.029+.102*u+r*Math.cos(tau*v)
      const z=.263-.42*u+.07*(Math.cos(tau*v)**2)*u
      return [x,y,z,dark.clone().lerp(blue,.54*u)]
    })
    // Small gill opening, raised eye and its bronze rim.
    body.oval([side*.29,.107,.368],[.021,.081,.054],0x49555e)
    body.oval([side*.282,.124,.394],[.025,.082,.059],0x869ba5)
    body.oval([side*.204,.288,.751],[.048,.075,.079],0x626b6a)
    body.oval([side*.229,.286,.771],[.042,.057,.062],0xbba885)
    body.oval([side*.244,.287,.776],[.041,.048,.052],0x09151a)
    body.oval([side*.277,.302,.792],[.009,.012,.013],0xeeffff)
  }
  body.oval([0,.166,1.115],[.059,.067,.023],0x1a2228)
  body.oval([0,.223,1.109],[.074,.027,.052],0x86969e)
  body.oval([0,.112,1.099],[.082,.026,.054],0xb7b8aa)
  return body.geometry()
}
