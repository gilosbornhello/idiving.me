import { strict as assert } from 'node:assert'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import { mkdtempSync,mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

const root=process.env.OSSTACK_SCRATCH_ROOT||join(tmpdir(),'osstack')
mkdirSync(root,{recursive:true})
const out=mkdtempSync(join(root,'idiving-rigs-'))
console.log(out)
const remote=process.argv[2]
if(remote) assert.equal(remote,'https://idiving.me/')
const server=remote?null:await preview({preview:{host:'127.0.0.1',port:0}})
const url=remote||server.resolvedUrls.local[0]
const safari=process.env.WEBKIT==='1'
const browser=await (safari?webkit.launch():chromium.launch({channel:'chrome'}))
const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:3,locale:'zh-CN'})
page.setDefaultTimeout(remote?60000:15000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error') errors.push(m.text().slice(0,240))})
page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
const shot=name=>page.screenshot({path:join(out,name+'.png'),scale:'css',animations:'disabled'})
const act=key=>page.locator('[data-act="'+key+'"]').first().tap()
const choose=value=>page.locator('[data-value="'+value+'"]').tap()
const state=async(camera,rig)=>page.locator('main[data-camera="'+camera+'"][data-rig="'+rig+'"]').waitFor()
const output=selector=>page.locator(selector).textContent()
const angle=()=>output('.heading span')
const depth=async()=>Number(await output('#depth'))
const wait=ms=>page.waitForTimeout(ms)
async function fit(){
  const fail=await page.evaluate(()=>{
    const buttons=Array.from(document.querySelectorAll('main button,.stick,.console,.heading,.location')).filter(b=>b.offsetWidth>0)
    const overlap=[]
    for(const [i,b] of buttons.entries()){
      const r=b.getBoundingClientRect()
      if(r.left<0||r.right>innerWidth+.5||r.bottom>innerHeight+.5||r.top<0)overlap.push([b.outerHTML.slice(0,52),'outside'])
      for(const c of buttons.slice(i+1)){
        if(c.contains(b)||b.contains(c))continue
        const t=c.getBoundingClientRect()
        if(Math.min(t.right,r.right)>Math.max(t.left,r.left)+1 && Math.min(t.bottom,r.bottom)>Math.max(t.top,r.top)+1)
          overlap.push([b.outerHTML.slice(0,52),c.outerHTML.slice(0,52)])
      }
    }
    return overlap
  })
  if(fail.length)errors.push([page.viewportSize(),fail])
}
try{
  await page.goto(url+'?view=dive&site=manta-point')
  await page.waitForFunction(()=>document.querySelector('#time')?.textContent > '00:00')
  await state('follow','single')
  assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').some(r=>r.name.endsWith('/images/manta.webp'))),false)
  await shot('follow')
  await fit()
  await act('setup')
  await choose('observer')
  await choose('ccr')
  await shot('setup')
  await act('apply')
  await state('observer','ccr')
  assert.equal(await output('.gas-unit'),'%')
  await wait(2300)
  await shot('observer-ccr')
  assert.ok(page.url().includes('rig=ccr'))
  if(!safari){
    const touch=await page.context().newCDPSession(page)
    const send=(type,...touchPoints)=>touch.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints})
    const stick=await page.locator('.stick').boundingBox()
    const sink=await page.locator('[data-move=sink]').boundingBox()
    const left={x:stick.x+stick.width/2,y:stick.y+stick.height/2-32,id:1}
    const right={x:180,y:370,id:2}
    const down={x:sink.x+40,y:sink.y+22,id:3}
    const heading=await angle()
    await send('Start',left,right)
    await send('Move',left,{...right,x:275})
    await wait(380)
    await send('End')
    assert.equal(await angle(),heading)
    await send('Start',{x:150,y:420,id:1},{x:248,y:420,id:2})
    await send('Move',{x:95,y:420,id:1},{x:290,y:420,id:2})
    await send('End')
    await wait(250)
    await shot('zoom')
    await act('center')
    await act('setup')
    await choose('follow')
    await choose('sidemount')
    await act('apply')
    await state('follow','sidemount')
    const before=await depth()
    await send('Start',left,right,down)
    await send('Move',left,{...right,x:267},down)
    await wait(700)
    assert.notEqual(await angle(),heading)
    assert.ok(await depth()>before+.4)
    await shot('three-touch')
    await send('Cancel')
    await wait(80)
    assert.equal(await page.locator('.held,.steering').count(),0)
    await wait(1000)
    const drift=await depth()
    await wait(500)
    assert.ok(Math.abs(await depth()-drift)<.12)
  }
  for(const rig of ['single','sidemount','twin','ccr']){
    await act('setup')
    await choose('observer')
    await choose(rig)
    await act('apply')
    await state('observer',rig)
    await wait(220)
    await shot(rig)
    assert.equal(await output('.gas-unit'),rig==='ccr'?'%':'bar')
  }
  await page.reload()
  await state('observer','ccr')
  for(const [width,height] of [[320,568],[568,320],[667,375],[844,390],[768,1024],[1024,768],[1366,768]]){
    await page.setViewportSize({width,height})
    await wait(280)
    await fit()
    await shot('size-'+width)
    if(width===568){await act('setup');await shot('compact');await act('close')}
  }
  await act('setup')
  await choose('first')
  await choose('twin')
  await act('apply')
  await state('first','twin')
  await shot('first')
  await page.keyboard.press('v')
  await state('follow','twin')
  await page.keyboard.press('g')
  await state('follow','ccr')
  await shot('chase')
  await act('pause')
  await act('finish')
  await act('log')
  assert.ok((await output('.entries .site-row')).includes('CCR'))
  assert.deepEqual(errors,[])
  console.log(safari?'WebKit':'Chrome',url,'3 cameras, 4 rigs, touch controls, rotation, journal passed')
} catch(e){
  await shot('failure').catch(()=>{})
  console.log('errors',JSON.stringify(errors).slice(0,1500))
  throw e
}finally{ await browser.close();await server?.close() }
