import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1000,height:800}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{window.recordedMotion=[];const orig=Element.prototype.animate;Element.prototype.animate=function(frames,options){window.recordedMotion.push({cls:String(this.className),frames});return orig.call(this,frames,options)}})
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/swipe-transitions-fixture.html')
 const swipe=p.locator('.win-swipe-control');await swipe.locator('.normal').waitFor();assert.equal(await swipe.locator('.normal').innerText(),'Alpha')
 await p.locator('#change').click();await swipe.locator('.special').waitFor();assert.equal(await swipe.locator('.special').innerText(),'Beta');assert.ok(await p.evaluate(()=>window.recordedMotion.some(a=>JSON.stringify(a.frames).includes('46px'))))
 await p.locator('#write').click();await swipe.locator('.normal').waitFor();assert.equal(await swipe.locator('.normal').innerText(),'Gamma');assert.ok(await p.evaluate(()=>window.recordedMotion.some(a=>JSON.stringify(a.frames).includes('29px'))))
 assert.deepEqual(errors,[]);console.log('SwipeControl content transitions literal/runtime and selector with nested cached panel PASS')
}finally{await b?.close();await s.close()}
