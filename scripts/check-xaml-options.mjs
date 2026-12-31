import assert from 'node:assert/strict'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue({features:{prodDevtools:true}})],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}})
await server.listen()
let browser
try{
 browser=await chromium.launch({channel:'msedge',headless:true})
 const page=await browser.newPage({viewport:{width:1050,height:950}})
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(0,400))})
 await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/xaml-options-fixture.html')
 await page.locator('#slider-inline').waitFor({timeout:60000})
 assert.equal(await page.locator('#slider-inline .win-slider-header').innerText(),'Rich header')
 assert.equal(await page.locator('#slider-resource .win-slider-header').innerText(),'Rich header')
 assert.equal(await page.locator('#switch-template .win-switch-header').innerText(),'Rich header')
 assert.equal(await page.locator('#switch-template .win-switch-label').innerText(),'Rich off')
 await page.locator('#switch-template [role=switch]').click()
 assert.equal(await page.locator('#switch-template .win-switch-label').innerText(),'Rich on')
 assert.equal(await page.locator('#switch-inline .win-switch-header').innerText(),'Inline title')
 assert.equal(await page.locator('#switch-inline .win-switch-label').innerText(),'Inline off')
 await page.locator('#switch-inline [role=switch]').click()
 assert.equal(await page.locator('#switch-inline .win-switch-label').innerText(),'Inline on')
 assert.equal(await page.locator('#switch-default .win-switch-label').innerText(),'Disabled')
 await page.locator('#switch-default [role=switch]').click()
 assert.equal(await page.locator('#switch-default .win-switch-label').innerText(),'Enabled')
 const no=page.locator('#multi-no-box'),yes=page.locator('#multi-box')
 assert.equal(await no.locator('.list-selection-check.is-visible').count(),0)
 assert.equal(await yes.locator('.list-selection-check.is-visible').count(),2)
 assert.equal(await no.locator('.win-list-item.multi-select').count(),0)
 assert.equal(await yes.locator('.win-list-item.multi-select').count(),2)
 await no.getByRole('option').nth(0).click();await no.getByRole('option').nth(1).click()
 assert.equal(await no.locator('[aria-selected=true]').count(),2)
 assert.equal(await page.locator('#xaml-text-align input').evaluate(el=>getComputedStyle(el).textAlign),'right')
 assert.equal(await page.locator('#xaml-text-align-legacy input').evaluate(el=>getComputedStyle(el).textAlign),'center')
 assert.equal(await page.locator('#xaml-text-align input').getAttribute('dir'),'auto')
 assert.equal(await page.locator('#xaml-text-align input').evaluate(el=>getComputedStyle(el,'::selection').backgroundColor),'rgb(18, 52, 86)')
 await page.locator('#xaml-scroll').hover();await page.mouse.wheel(0,10);await page.waitForFunction(()=>document.querySelector('#scroll-result')?.textContent?.includes('SmallIncrement'));
 for(const id of ['toolkit-wrap','toolkit-wrap-layout']){const box=page.locator('#'+id+(id==='toolkit-wrap-layout'?' .win-layout-panel-content':''));assert.deepEqual(await box.evaluate(el=>[getComputedStyle(el).columnGap,getComputedStyle(el).rowGap]),['10px','7px']);const pos=await box.evaluate(el=>[...el.children].filter(c=>c.classList.contains('win-border')).map(c=>[c.offsetLeft,c.offsetTop]));assert.ok(pos.length>=3,JSON.stringify(pos));assert.equal(pos[1][0]-pos[0][0],90);assert.equal(pos[2][1]-pos[0][1],42)}
 const rpt=page.locator('#repeater-wrap'); await page.waitForFunction(()=>{const el=document.querySelector('#repeater-wrap');const c=el?.querySelectorAll('.win-items-repeater-element');return c?.length>=3&&parseFloat(c[1].style.left)===90&&parseFloat(c[2].style.top)===42});
 assert.deepEqual(errors,[])
 const registered=await page.evaluate(()=>window.auditRegistry);assert.deepEqual(registered.missing,[])
 for(const n of ['Slider.HeaderTemplate','ToggleSwitch.Header','ToggleSwitch.HeaderTemplate','ToggleSwitch.OnContent','ToggleSwitch.OffContent','ToggleSwitch.OnContentTemplate','ToggleSwitch.OffContentTemplate'])assert.ok(registered.names.includes(n),n)
 console.log('Slider inline/resource header; ToggleSwitch inline/resource/state templates and default labels; ListView multi-selection checkbox visibility + selection; registry passed')
} finally {await browser?.close();await server.close()}

