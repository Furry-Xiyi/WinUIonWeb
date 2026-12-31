import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1000,height:800}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{window.recordedMotion=[];const orig=Element.prototype.animate;Element.prototype.animate=function(frames,options){window.recordedMotion.push({cls:String(this.className),frames});return orig.call(this,frames,options)}})
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/pivot-container-fixture.html')
 const pivot=p.locator('#pivot'),item=()=>pivot.locator('.win-pivot-item:visible')
 const get=el=>el.evaluate(e=>[getComputedStyle(e).backgroundColor,getComputedStyle(e.querySelector('.win-pivot-item-content-presenter')).margin])
 await item().waitFor();assert.deepEqual(await get(item()),['rgb(255, 0, 0)','8px'])
 await pivot.getByRole('tab',{name:'Two'}).click();await p.waitForFunction(()=>document.querySelector('#pivot [role=tab][aria-selected=true]')?.innerText==='Two'&&[...document.querySelectorAll('#pivot .win-pivot-item')].some(e=>e.getClientRects().length&&getComputedStyle(e).backgroundColor==='rgb(0, 0, 255)'))
 assert.deepEqual(await get(item()),['rgb(0, 0, 255)','20px'])
 assert.ok(await p.evaluate(()=>window.recordedMotion.some(a=>a.cls.includes('win-pivot-item-host')&&JSON.stringify(a.frames).includes('33px'))))
 await p.locator('#replace').click();assert.deepEqual(await get(item()),['rgb(0, 128, 0)','10px'])
 assert.deepEqual(await get(p.locator('#inline .win-pivot-item:visible')),['rgb(255, 255, 0)','12px'])
 assert.deepEqual(errors,[]);console.log('Pivot ItemContainerStyle/Selector actual container setters, inline local precedence, runtime replacement, real entrance transition PASS')
}finally{await b?.close();await s.close()}
