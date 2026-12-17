// Keep the CSS input plane and text at native resolution. Only the 3D drawing
// buffer changes. Hysteresis prevents repeated allocations near a threshold.
export function resolution(mobile:boolean){
  let level=2,elapsed=0,samples=0,slow=0
  const budgets=[335000,525000,800000]
  function ratio(w:number,h:number,dpr:number){
    const limit=mobile?budgets[level]:2500000
    return Math.min(dpr,mobile?1.65:Infinity,Math.sqrt(limit/(w*h)))
  }
  function reset(){
    elapsed=samples=slow=0
  }
  function observe(ms:number){
    if(!mobile||ms<1||ms>180)return false
    samples++
    elapsed+=ms
    if(ms>25)slow++
    const previous=level
    if(elapsed>=1350 && slow/samples>.28 && level>0)level--
    else if(elapsed>=5500 && slow/samples<.045 && elapsed/samples<18.8 && level<2)level++
    if(level!==previous||elapsed>=5500)reset()
    return level!==previous
  }
  return {ratio,observe,reset}
}
