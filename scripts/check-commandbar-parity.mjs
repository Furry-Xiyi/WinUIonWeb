import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1000,height:800}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{window.recordedMotion=[];const orig=Element.prototype.animate;Element.prototype.animate=function(frames,options){window.recordedMotion.push({cls:String(this.className),frames});return orig.call(this,frames,options)}});await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/commandbar-parity-fixture.html')
 await p.locator('.normal').waitFor();assert.equal(await p.locator('.normal').innerText(),'Alpha');assert.equal(await p.locator('.direct-template').innerText(),'Plain')
 await p.locator('#change').click();await p.locator('.special').waitFor();assert.equal(await p.locator('.special').innerText(),'Beta')
 assert.ok(await p.evaluate(()=>window.recordedMotion.some(a=>JSON.stringify(a.frames).includes('44px'))),JSON.stringify(await p.evaluate(()=>window.recordedMotion)))
 const open=()=>p.locator('.win-commandbar').first().locator('.commandbar-more-button').click()
 const overlay=p.locator('.commandbar-light-dismiss-layer:visible'),menu=p.locator('.commandbar-overflow-content-root:visible')
 await open();await menu.waitFor();await p.waitForTimeout(450);assert.equal(await overlay.count(),1)
 assert.ok(await overlay.evaluate(e=>getComputedStyle(e).backgroundColor!=='rgba(0, 0, 0, 0)'))
 const style=await menu.evaluate(e=>{const presenter=e.querySelector('.commandbar-overflow-presenter'),s=getComputedStyle(presenter);return {width:e.offsetWidth,padding:s.padding,background:s.backgroundColor,radius:s.borderRadius,font:getComputedStyle(e.querySelector('.appbar-button-overflow-label')).fontSize}})
 assert.deepEqual(style,{width:240,padding:'10px',background:'rgb(255, 204, 221)',radius:'12px',font:'17px'})
 await menu.getByRole('menuitem',{name:'Secondary'}).click();await menu.waitFor({state:'hidden'});assert.equal(await p.locator('#count').innerText(),'1')
 await p.locator('#off').click();await open();await overlay.waitFor();assert.equal(await overlay.evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');await p.keyboard.press('Escape');await menu.waitFor({state:'hidden'})
 await p.locator('#on').click();await open();await overlay.waitFor();assert.ok(await overlay.evaluate(e=>getComputedStyle(e).backgroundColor!=='rgba(0, 0, 0, 0)'));await p.keyboard.press('Escape')
 assert.deepEqual(errors,[]);console.log('CommandBar content template/selector/transition, overflow style and real overlay modes PASS')
}finally{await b?.close();await s.close()}
