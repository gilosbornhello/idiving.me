// Browser-frame timings reflect the test host, not the phone used for viewport emulation.
import { chromium, devices } from 'playwright'
import { preview } from 'vite'
const server=await preview({preview:{host:'127.0.0.1',port:0}})
const browser=await chromium.launch({channel:'chrome'})
try{
  for(const site of ['manta-point','barracuda-point','okikawa-maru']){
    const page=await browser.newPage({...devices['Pixel 7']})
    page.on('pageerror', e=>console.error(e))
    await page.addInitScript(()=>{
      const gl=WebGL2RenderingContext.prototype
      window.cost={calls:0,tris:0}
      for(const method of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
        const original=gl[method]
        gl[method]=function(...args){
          window.cost.calls++
          if(args[0]===this.TRIANGLES)window.cost.tris+=(method.includes('Elements')?args[1]:args[2])*(method.includes('Instanced')?args.at(-1):1)/3
          return original.apply(this,args)
        }
      }
    })
    await page.goto(server.resolvedUrls.local[0]+'?view=dive&site='+site+(process.argv[2]||''))
    await page.waitForFunction(()=>window.cost.calls>0)
    await page.waitForTimeout(1400)
    await page.locator('.cruise').tap()
    const result=await page.evaluate(async()=>{
      const canvas=document.querySelector('.viewport')
      const evidence=[]
      let prev=0
      await new Promise(resolve=>{
        function step(t){
          if(prev && window.cost.calls)evidence.push([t-prev,window.cost.calls,window.cost.tris])
          window.cost.calls=window.cost.tris=0
          prev=t
          if(evidence.length && evidence.reduce((a,f)=>a+f[0],0)>=4200)resolve()
          else requestAnimationFrame(step)
        }
        requestAnimationFrame(step)
      })
      const mean=i=>Math.round(evidence.reduce((a,f)=>a+f[i],0)/evidence.length)
      const durations=evidence.map(f=>f[0]).sort((a,b)=>a-b)
      return {pixels:canvas.width*canvas.height,calls:mean(1),triangles:mean(2),
        fps:+(1000*durations.length/durations.reduce((a,b)=>a+b,0)).toFixed(1),
        p95ms:+durations[Math.floor(durations.length*.95)].toFixed(1)}
    })
    console.log(site,JSON.stringify(result))
    await page.close()
  }
}finally{await browser.close();await server.close()}
