import assert from 'node:assert/strict'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const server = await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}})
await server.listen()
let browser
try {
  browser = await chromium.launch({channel:'msedge',headless:true})
  const page = await browser.newPage({viewport:{width:1280,height:1000}})
  const warnings=[], errors=[], observerWarnings=[]
  page.on('console', msg=>{if(msg.type()==='warning' && /duplicate keys/i.test(msg.text()))warnings.push(msg.text())})
  page.on('pageerror',error=>{if(/^ResizeObserver loop completed with undelivered notifications\.$/.test(error.message))observerWarnings.push(error.message);else errors.push(error.message)})
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/scripts/panel-fragment-fixture.html`)
  await page.locator('#pager .pager-page-button').first().waitFor({timeout:60000})
  const panels=['stack','layout','wrap','variable','grid','canvas','relative']
  await page.evaluate(()=>{window.saved=Object.fromEntries(['stack','layout','wrap','variable','grid','canvas','relative'].map(n=>[n,Array.from(document.querySelectorAll(`#${n} [data-panel-item]`)).filter(e=>['1','12','B1','B2'].includes(e.dataset.panelItem)).map(e=>[e.dataset.panelItem,e])]))})
  for(let i=0;i<=24;i++){
    const last=i%2===1
    // Exercise actual button click, not just a runtime array assertion.
    if(i) await page.locator(`#pager .pager-page-button`).filter({hasText:new RegExp(`^${last?12:1}$`)}).click()
    await page.evaluate(next=>window.change(next),last)
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    const state=await page.evaluate(panels=>({pager:[...document.querySelectorAll('#pager .pager-page-button')].map(e=>e.textContent.trim()),panels:Object.fromEntries(panels.map(n=>[n,[...document.querySelectorAll(`#${n} [data-panel-item]`)].map(e=>e.dataset.panelItem)])),identity:panels.every(n=>window.saved[n].every(([label,e])=>e.isConnected && document.querySelector(`#${n} [data-panel-item="${label}"]`)===e))}),panels)
    const expected=last?['1','gap','8','9','10','11','12','B2','B1']:['1','2','3','4','5','gap','12','B1','B2']
    try { assert.equal(await page.locator('#pager .pager-page-button[aria-current="page"]').textContent(),String(last?12:1)); assert.deepEqual(state.pager,expected.slice(0,7).filter(x=>x!=='gap')); for(const n of panels) assert.deepEqual(state.panels[n],expected,n);assert(state.identity,'Stable keyed DOM identity') }
    catch(e) { console.log(JSON.stringify({i,last,state,warnings,errors}));throw e }
  }
  assert.deepEqual(errors,[]);assert.deepEqual(warnings,[])
  console.log('25 real PagerControl/7-panel render snapshots passed; no duplicates, leaked buttons, or changed keyed nodes.')
  if(observerWarnings.length) console.log('Existing ResizeObserver loop notifications (also reproduced on f6d004a):',observerWarnings.length)
} finally { await browser?.close(); await server.close() }



