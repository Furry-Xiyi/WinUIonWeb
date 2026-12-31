import assert from 'node:assert/strict'
import {createServer} from 'vite'
import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0},optimizeDeps:{include:['vue']}})
await server.listen();let browser
try {
 browser=await chromium.launch({channel:'msedge',headless:true});const page=await browser.newPage({viewport:{width:900,height:700},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/virtual-uniform-grid-fixture.html')
 const root=page.locator('#generic'),tile=page.locator('.uniform-option'),port=page.locator('.uniform-scroll-viewer .win-scroll-viewer-viewport')
 await tile.first().waitFor({timeout:90000});assert.equal(await tile.first().getAttribute('aria-setsize'),'2000')
 assert.ok(await tile.count()<150);assert.equal(await tile.first().locator('.generic-title').innerText(),'Title 0 a')
 await page.evaluate(()=>window.virtualUniformFixture.suffix.value='b');await page.waitForFunction(()=>document.querySelector('.generic-title')?.textContent==='Title 0 b')
 await page.evaluate(()=>window.virtualUniformFixture.rows.value[0].title='Changed');await page.waitForFunction(()=>document.querySelector('.generic-title')?.textContent==='Changed b')
 // A stable buffered row does not remount and its arbitrary slot stays reactive.
 await page.evaluate(()=>{window.firstTile=document.querySelector('.uniform-option');document.querySelector('.uniform-scroll-viewer .win-scroll-viewer-viewport').scrollTop=68})
 await page.waitForTimeout(100);assert.ok(await page.evaluate(()=>window.firstTile===document.querySelector('.uniform-option')))
 await port.evaluate(e=>e.scrollTop=e.scrollHeight);await page.waitForFunction(()=>document.querySelector('.uniform-option:last-child')?.getAttribute('aria-posinset')==='2000')
 assert.equal(await tile.last().locator('.generic-title').innerText(),'Title 1999 b')
 await root.focus();await page.keyboard.press('End');await page.waitForFunction(()=>document.querySelector('.uniform-option[aria-selected=true]')?.dataset.gridIndex==='1999')
 await page.keyboard.press('Home');await page.waitForFunction(()=>document.querySelector('.uniform-option[aria-selected=true]')?.dataset.gridIndex==='0')
 await page.evaluate(()=>window.virtualUniformFixture.width.value=250);await page.waitForTimeout(120);assert.ok(await port.evaluate(e=>e.clientWidth<300))
 await page.evaluate(()=>{window.virtualUniformFixture.rows.value=Array.from({length:4},(_,i)=>({key:`new-${i}`,title:`New ${i}`}));window.virtualUniformFixture.selected.value=window.virtualUniformFixture.rows.value[0]})
 await page.waitForFunction(()=>document.querySelectorAll('.uniform-option').length===4);assert.equal(await tile.first().locator('.generic-title').innerText(),'New 0 b');assert.equal(await tile.last().getAttribute('aria-setsize'),'4')
 await page.evaluate(()=>window.virtualUniformFixture.mounted.value=false);await root.waitFor({state:'detached'});assert.deepEqual(errors,[])
 console.log('VirtualizingUniformGrid generic slots/reactive item content/keyed overlap/jump/resize/replacement/keyboard and teardown PASS')
}finally{await browser?.close();await server.close()}
