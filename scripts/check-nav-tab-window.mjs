import assert from 'node:assert/strict'
import {createServer} from 'vite'
import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:null},optimizeDeps:{noDiscovery:true,include:['vue']}})
await server.listen()
let browser
try {
 browser=await chromium.launch({channel:'msedge',headless:true})
 for(const mode of (process.env.NAV_TAB_MODES??'nav,tab').split(',')){
  const page=await browser.newPage({viewport:{width:1100,height:800},reducedMotion:'reduce'}),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/nav-tab-window-fixture.html?mode='+mode,{timeout:120000})
  const items=page.locator(mode==='nav'?'.win-nav-left-scrollable .win-nav-item':'.win-tab-view-item')
  await items.first().waitFor({timeout:120000})
  await page.waitForTimeout(400)
  const viewport=page.locator(mode==='nav'?'.win-nav-left-scrollable .win-scroll-viewer-viewport':'.win-tab-view-scroll-viewer').first()
  const extent=()=>viewport.evaluate((v,m)=>m==='nav'?{size:v.clientHeight,extent:v.scrollHeight,offset:v.scrollTop}:{size:v.clientWidth,extent:v.scrollWidth,offset:v.scrollLeft},mode)
  const initial={...await extent(),count:await items.count()}
  console.log(mode,'initial',initial,'errors',errors)
  assert.ok(initial.extent>(mode==='nav'?15000:45000));assert.ok(initial.count<60)
  await items.first().focus()
  await page.keyboard.press('End');await page.waitForTimeout(200)
  const active=await page.evaluate(()=>document.activeElement.textContent)
  assert.ok(active.includes('499'),active)
  const end=await extent();assert.ok(end.offset>end.extent-end.size-150,JSON.stringify(end))
  if(mode==='nav'){
    await page.keyboard.press('Enter');await page.waitForTimeout(250)
    assert.equal(await page.evaluate(()=>window.navTabFixture.nav.value.SelectedItem?.Tag),'item-499')
  }else{
    await page.keyboard.press('Enter');await page.waitForTimeout(250)
    assert.ok(await page.locator('.win-tab-view-content-panel:not([hidden])').textContent().then(s=>s.includes('499')))
  }
  await page.keyboard.press('Home');await page.waitForTimeout(200)
  assert.ok((await extent()).offset<150)
  assert.ok(await items.count()<60)
  console.log(mode,'end',end,'home',await extent(),'count',await items.count())
  assert.deepEqual(errors,[])
  await page.close()
 }
}finally{await browser?.close();await server.close()}

