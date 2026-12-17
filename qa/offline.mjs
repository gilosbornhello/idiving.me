import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
const page=await browser.newPage({viewport:{width:1280,height:768},offline:true})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,200))})
page.setDefaultTimeout(6500)
const action=key=>page.locator('[data-act='+key+']').first().click()
try{
  await page.goto(pathToFileURL('release/idiving.me.html').href)
  await page.locator('.hero').waitFor()
  assert.ok(await page.locator('.seascape img').evaluate(img=>img.naturalWidth>800))
  await action('next')
  assert.equal(await page.locator('h1').textContent(),'梭鱼角')
  await action('map')
  await page.locator('.pin').first().waitFor()
  await page.getByRole('searchbox').fill('冲川丸号')
  await page.locator('.site-row').click()
  await action('dive')
  await page.waitForFunction(()=>document.querySelector('#time')?.textContent==='00:01')
  await page.keyboard.press('Escape')
  await page.locator('dialog[open]').waitFor()
  await action('finish')
  await action('log')
  await page.locator('.entries .site-row').waitFor()
  assert.equal(await page.locator('.entries b').first().textContent(),'冲川丸号')
  assert.deepEqual(errors,[])
  console.log('Offline selection, globe, 3D dive, pause and local log passed')
}finally{
  console.log('Errors',errors)
  await browser.close()
}
