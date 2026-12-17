// ~/.local/bin/ssd-run node qa/switch.mjs [https://idiving.me/]
// Set WEBKIT=1 to run touch taps in Playwright WebKit instead of Chrome.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'

const remote = process.argv[2]
if (remote) assert.equal(remote, 'https://idiving.me/')
const scratch = process.env.OSSTACK_SCRATCH_ROOT || join(tmpdir(), 'osstack')
mkdirSync(scratch, { recursive:true })
const out = mkdtempSync(join(scratch, 'idiving-switch-'))
const safari = process.env.WEBKIT === '1'
const browser = await (safari ? webkit.launch() : chromium.launch({channel:'chrome'}))
let server, page
const errors = []
const switcher = '.dive-top [data-act=switch]'
const cycle = ['observer','first','follow']
const shot = name => page.screenshot({path:join(out,name+'.png'),scale:'css',animations:'disabled'})
const depth = async () => Number(await page.locator('#depth').textContent())
const active = camera => page.locator('main[data-camera="'+camera+'"][data-rig=twin]').waitFor()
const idle = async () => {
  assert.equal(await page.locator('.held,.steering,dialog[open]').count(),0)
  assert.equal(await page.locator('.knob').evaluate(e=>e.style.transform),'')
}

async function target(selector) {
  const b = await page.locator(selector).boundingBox()
  assert.ok(b && b.width>=44 && b.height>=44, selector+' undersized: '+JSON.stringify(b))
  return {x:b.x+b.width/2, y:b.y+b.height/2}
}

// Lift only the secondary finger. A second pointer does not synthesize a click
// while the thumb stays on the joystick, so the real touch events matter here.
async function simultaneous() {
  const cdp = await page.context().newCDPSession(page)
  const send = (type,...touchPoints) => cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  const stick = await target('.stick')
  const thumb = {...stick, y:stick.y+30, id:1}
  const tap = {...await target(switcher), id:2}
  const before = await depth()
  try {
    await send('touchStart',thumb)
    for (const camera of cycle) {
      await send('touchStart',thumb,tap)
      await send('touchEnd',tap)
      await active(camera)
      assert.equal(await page.locator('.stick.steering').count(),1,'switch released the joystick')
    }
    await page.waitForFunction(d=>Number(document.querySelector('#depth').textContent)<d-.1,before)
  } finally {
    await send('touchEnd')
    await cdp.detach()
  }
  await idle()
  await page.waitForTimeout(1100) // let the swimmer coast to a stop
  const settled = await depth()
  await page.waitForTimeout(800)
  assert.ok(Math.abs(await depth()-settled)<.12,'joystick still moving after release')
}

async function exercise(width,height) {
  await page.setViewportSize({width,height})
  await active('follow')
  await page.locator(switcher).waitFor()
  await page.waitForTimeout(250)
  await idle()
  const {x,y} = await target(switcher)
  const cruise = page.locator('.cruise')
  await cruise.tap()
  const start = await depth()
  await page.waitForFunction(d=>Number(document.querySelector('#depth').textContent)>d,start)
  // Track even transient pauses or a cruise reset during a burst of taps.
  const baseline = await page.evaluate(()=>{
    const canvas=document.querySelector('canvas.viewport')
    const changes=[]
    const monitor=new MutationObserver(records=>changes.push(...records.map(r=>r.attributeName)))
    monitor.observe(document.querySelector('dialog'),{attributeFilter:['open']})
    monitor.observe(document.querySelector('.cruise'),{attributeFilter:['aria-pressed']})
    const gaps=[]
    let last=performance.now(),frame
    const tick=t=>{if(t>last)gaps.push(t-last);last=t;frame=requestAnimationFrame(tick)}
    frame=requestAnimationFrame(tick)
    window.finishCheck=()=>{
      monitor.disconnect()
      cancelAnimationFrame(frame)
      gaps.sort((a,b)=>a-b)
      return {changes,same:canvas===document.querySelector('canvas.viewport'),frames:gaps.length,
        p95ms:Math.round(gaps[Math.floor(gaps.length*.95)])}
    }
    return document.querySelector('#time').textContent
  })
  let previous = await depth()
  for (const camera of [...cycle,...cycle]) {
    await page.touchscreen.tap(x,y)
    await active(camera)
    assert.equal(await cruise.getAttribute('aria-pressed'),'true')
    assert.equal(await page.locator('[data-act=center]').isVisible(),camera==='observer')
    const next = await depth()
    assert.ok(next>=previous,'depth reset during cruise')
    previous=next
  }
  await page.waitForFunction(({time,d})=>document.querySelector('#time').textContent>time &&
    Number(document.querySelector('#depth').textContent)>d,{time:baseline,d:previous})
  const {changes,same,frames,p95ms} = await page.evaluate(()=>window.finishCheck())
  assert.deepEqual(changes,[])
  assert.ok(same && frames>0,'canvas replaced or frozen')
  assert.equal(new URL(page.url()).searchParams.get('camera'),'follow')
  assert.equal(new URL(page.url()).searchParams.get('rig'),'twin')
  await cruise.tap()
  await idle()
  await shot('follow-'+width)
  console.log(width+'×'+height,'host animation frames during switches and recovery',{frames,p95ms})
}

try {
  if (!remote) server = await preview({preview:{host:'127.0.0.1',port:0}})
  const url = remote || server.resolvedUrls.local[0]
  console.log(safari?'WebKit':'Chrome',url,out)
  page = await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:3,locale:'zh-CN'})
  page.setDefaultTimeout(remote?60000:15000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  await page.goto(url+'?view=dive&site=manta-point&camera=follow&rig=twin')
  await active('follow')
  await page.waitForFunction(()=>document.querySelector('#time')?.textContent>'00:00')
  if (!safari) await simultaneous()
  await exercise(390,844)
  await exercise(844,390)
  assert.deepEqual(errors,[])
  console.log('Camera tap cycles, cruise continuity and touch release passed')
} catch (e) {
  if (page) await shot('failure').catch(()=>{})
  console.error(errors)
  throw e
} finally {
  await browser.close()
  await server?.close()
}
