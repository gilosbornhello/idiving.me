// Run with ~/.local/bin/ssd-run node qa/live.mjs https://idiving.me/
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium, devices } from 'playwright'
import sharp from 'sharp'

assert.ok(process.argv[2], 'Usage: node qa/live.mjs <site URL>')
const base = new URL(process.argv[2])
assert.ok(!base.search && !base.hash && !base.username && !base.password, 'Use a clean site URL')
assert.ok(base.protocol === 'https:' ||
  (base.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname)),
  'Use HTTPS for public sites')
const origins = new Set([base.origin])
const canonical = ['https://idiving.me', 'https://www.idiving.me']
if (canonical.includes(base.origin)) canonical.forEach(host => origins.add(host))
const scratch = process.env.OSSTACK_SCRATCH_ROOT || join(tmpdir(), 'osstack')
mkdirSync(scratch, {recursive:true})
const out = mkdtempSync(join(scratch, 'idiving-live-'))
console.log('Screenshots:', out)
const browser = await chromium.launch({ channel:'chrome' })

async function check(mobile) {
  const label = mobile ? 'mobile' : 'desktop'
  const profile = mobile ? devices['Pixel 7'] : {viewport:{width:1440, height:900}}
  const ctx = await browser.newContext({...profile, locale:'zh-CN', serviceWorkers:'block'})
  const errors = []
  const page = await ctx.newPage()
  page.setDefaultTimeout(45000)
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text().slice(0,340)) })
  page.on('response', res => {
    if (res.status() >= 400) errors.push(res.status() + ' ' + new URL(res.url()).pathname)
  })
  page.on('requestfailed', req => {
    if (req.failure()?.errorText !== 'net::ERR_ABORTED') {
      errors.push(req.failure()?.errorText + ' ' + new URL(req.url()).pathname)
    }
  })
  // Filter every hop, including redirects, without accepting insecure certificates.
  const cdp = await ctx.newCDPSession(page)
  await ctx.routeWebSocket('**/*', socket => {
    errors.push('Blocked WebSocket')
    return socket.close()
  })
  cdp.on('Fetch.requestPaused', ({requestId, request}) => {
    const origin = new URL(request.url).origin
    const ok = origins.has(origin) && ['GET','HEAD'].includes(request.method)
    if (!ok) errors.push('Blocked ' + request.method + ' ' + origin)
    const command = ok ? cdp.send('Fetch.continueRequest', {requestId}) :
      cdp.send('Fetch.failRequest', {requestId, errorReason:'BlockedByClient'})
    command.catch(e => {if (!page.isClosed()) errors.push(e.message)})
  })
  await cdp.send('Fetch.enable', {patterns:[{urlPattern:'*',requestStage:'Request'}]})

  const press = selector => mobile ? page.locator(selector).tap() : page.locator(selector).click()
  const act = key => press('[data-act="'+key+'"]')
  const capture = async name => {
    const png = await page.screenshot({path:join(out,label+'-'+name+'.png'), animations:'disabled', scale:'css'})
    const {width, height} = page.viewportSize()
    // Inspect central scenery, excluding the dive instrument panels and map sidebar.
    const region = name==='globe' ?
      (mobile ? [.3,.25,.4,.19] : [.57,.38,.24,.31]) : [.22,.32,.56,.34]
    const [left,top,w,h] = region.map((f,i)=>Math.round(f * (i % 2 ? height : width)))
    const pixels = await sharp(png).extract({left,top,width:w,height:h}).png().toBuffer()
    const {channels} = await sharp(pixels).stats()
    assert.ok(channels[2].mean > 45 && channels[1].stdev > 12, label+' '+name+' appears blank')
  }
  const touch = points => cdp.send('Input.dispatchTouchEvent', {
    type:points.length ? 'touchStart' : 'touchEnd', touchPoints:points,
  })
  async function swim(key, selector, yOffset, checkDepth) {
    if (mobile) {
      const b = await page.locator(selector).boundingBox()
      assert.ok(b, 'Missing touch control ' + selector)
      await touch([{x:b.x+b.width/2,y:b.y+b.height/2+yOffset}])
    } else await page.keyboard.down(key)
    try {
      await page.waitForFunction(checkDepth)
    } finally {
      if (mobile) await touch([])
      else await page.keyboard.up(key)
    }
  }

  try {
    const doc = await page.goto(base.href, {waitUntil:'networkidle'})
    assert.equal(doc.status(), 200)
    assert.equal(await page.locator('.hero h1').textContent(), '蝠鲼岬')
    assert.equal(await page.locator('.tile').count(), 300)
    await page.waitForFunction(()=>document.querySelector('.seascape img')?.naturalWidth >= 800)
    await capture('home')
    await act('map')
    await page.locator('.atlas:not(.flat) canvas').waitFor()
    await page.locator('.pin').first().waitFor()
    await page.waitForLoadState('networkidle')
    await page.waitForFunction(()=>['day','cloud'].every(name =>
      performance.getEntriesByType('resource').some(r=>r.name.endsWith('/images/'+name+'-hd.webp'))))
    assert.equal(await page.locator('.map-list .site-row').count(), 300)
    await capture('globe')
    await page.getByRole('searchbox').fill('Manta Point')
    await press('.pin[data-id="manta-point"]')
    await act('dive')
    await page.locator('canvas.viewport').waitFor()
    await page.waitForFunction(()=>document.querySelector('#time')?.textContent !== '00:00')
    await capture('dive')
    // Starting view is pitched slightly downward, so forward travel also increases depth.
    await swim('w','.stick',-35,()=>Number(document.querySelector('#depth').textContent)>=6.2)
    await swim('e','[data-move=sink]',0,()=>Number(document.querySelector('#depth').textContent)>=6.8)
    await swim('q','[data-move=rise]',0,()=>Number(document.querySelector('#depth').textContent)<6)
    await act('pause')
    await page.locator('dialog[open]').waitFor()
    const elapsed = await page.locator('#time').textContent()
    await page.waitForTimeout(1050)
    assert.equal(await page.locator('#time').textContent(), elapsed)
    await act('finish')
    await act('log')
    await page.reload({waitUntil:'networkidle'})
    assert.equal(await page.locator('.entries .site-row b').textContent(), '蝠鲼岬')
    const deep = new URL('?view=dive&site=okikawa-maru',base)
    const direct = await page.goto(deep.href,{waitUntil:'networkidle'})
    assert.equal(direct.status(), 200)
    assert.equal(await page.locator('.dive h1').textContent(), '冲川丸号')
    await page.waitForFunction(()=>document.querySelector('#time')?.textContent !== '00:00')
    await capture('wreck')
    const extra = new URL('?view=dive&site=blue-water-wreck&camera=observer&rig=ccr',base)
    assert.equal((await page.goto(extra.href,{waitUntil:'networkidle'})).status(),200)
    await page.locator('main[data-camera=observer][data-rig=ccr]').waitFor()
    assert.equal(await page.locator('.dive h1').textContent(),'蓝水沉船')
    assert.equal(await page.locator('.gas-unit').textContent(),'%')
    await capture('observer')
    await act('setup')
    await press('[data-value=follow]')
    await press('[data-value=twin]')
    await act('apply')
    await page.locator('main[data-camera=follow][data-rig=twin]').waitFor()
    assert.equal(await page.locator('.gas-unit').textContent(),'bar')
    await capture('twin')
    assert.deepEqual(errors, [])
    console.log(label, doc.url(), 'home, globe, dive, controls, pause, saved log, deep links, observer CCR and twin passed')
  } catch (err) {
    console.error(label, 'errors:', errors)
    await page.screenshot({path:join(out,label+'-failure.png'),timeout:3000}).catch(()=>{})
    throw err
  } finally {
    await ctx.close()
  }
}

try {
  await check(false)
  await check(true)
} finally {
  await browser.close()
}
