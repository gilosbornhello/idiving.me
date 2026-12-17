// Render the actual terrain, fauna and diver for every catalogue entry in one GL context.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { sites } from '../src/sites.ts'

const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:null}})
await server.listen()
const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage()
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
try{
  await page.goto(server.resolvedUrls.local[0])
  await page.evaluate(async()=>{
    window.inspectSite=(await import('/qa/render-scene.js')).inspectSite
  })
  for(const mobile of [true,false]){
    for(let index=0;index<sites.length;index++){
      await page.evaluate(o=>window.inspectSite(o),{site:sites[index],index,mobile})
      if((index+1)%100===0)console.log(mobile?'mobile':'desktop',index+1,'scenes')
    }
  }
  assert.deepEqual(errors,[])
  console.log('Passed',sites.length*2,'WebGL renders and terrain checks')
}finally{
  await browser.close()
  await server.close()
}
