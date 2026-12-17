import {chromium,webkit} from 'playwright'
import {preview} from 'vite'
import {sites} from '../src/sites.ts'
import {strict as assert} from 'node:assert'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const out=mkdtempSync(join(process.env.OSSTACK_SCRATCH_ROOT||tmpdir(),'idiving-directory-'))
console.log(out)
const server=await preview({preview:{host:'127.0.0.1',port:0}})
const url=server.resolvedUrls.local[0]
try{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{})
    try{
      const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:320,height:568},locale:'zh-CN'})
      const errors=[]
      page.setDefaultTimeout(12000)
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
      const snap=name=>page.screenshot({path:join(out,engine.name()+'-'+name+'.png'),scale:'css'})
      const act=key=>page.locator('[data-act='+key+']').first().tap()
      const last=sites.at(-1)
      const longest=sites.toSorted((a,b)=>b.en.length-a.en.length)[0]
      await page.goto(url+'?site='+last.id,{waitUntil:'networkidle'})
      await page.locator('.tile[aria-pressed=true]').waitFor()
      assert.equal(await page.locator('.tile').count(),300)
      const tile=await page.locator('.tile[aria-pressed=true]').boundingBox()
      assert.ok(tile.x>=0&&tile.x+tile.width<=322)
      await snap('end')
      await act('all')
      assert.equal(await page.locator('.rows .site-row').count(),300)
      await page.getByRole('searchbox').fill(longest.en)
      await page.locator('.rows [data-id="'+longest.id+'"]').tap()
      assert.equal(await page.locator('.hero h1').textContent(),longest.name)
      await snap('longest')
      await page.setViewportSize({width:568,height:320})
      await page.waitForTimeout(300)
      await snap('landscape')
      await act('map')
      await page.locator('.pin.cluster').first().waitFor()
      await snap('map')
      await page.setViewportSize({width:390,height:844})
      await page.waitForTimeout(300)
      await page.locator('.pin.cluster.active').tap()
      await page.locator('.map-popup .rows .site-row').first().waitFor()
      await snap('popup')
      await page.locator('.map-popup [data-act=close]').tap()
      await page.locator('select').first().selectOption({label:last.country})
      assert.equal(await page.locator('.directory .site-row').count(),sites.filter(s=>s.code===last.code).length)
      await page.getByRole('searchbox').fill(last.name)
      await page.locator('.pin[data-id="'+last.id+'"]').tap()
      await act('dive')
      await page.locator('main[data-rig=single]').waitFor()
      assert.equal(await page.locator('h1').textContent(),last.name)
      assert.deepEqual(errors,[])
      console.log(engine.name(),'last tile, long names, both orientations, globe clusters, region and site search, launch passed')
    }finally{await browser.close()}
  }
}finally{await server.close()}
