import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1100,height:850}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/progress-step-fixture.html')
 await p.waitForFunction(()=>document.querySelector('#default-values')?.textContent==='0.1|1');assert.equal(await p.locator('#configured').innerText(),'0.25|8|20');await p.locator('#change').click();assert.equal(await p.locator('#configured').innerText(),'2|15|20');await p.locator('#step').focus();await p.keyboard.press('ArrowRight');await p.keyboard.press('PageUp');assert.equal(await p.locator('#configured').innerText(),'2|15|20');await p.locator('#step-api').click();assert.equal(await p.locator('#configured').innerText(),'2|15|35');assert.equal(await p.locator('#step').getAttribute('aria-valuenow'),'35');assert.deepEqual(errors,[]);console.log('ProgressBar RangeBase metadata defaults, literal/bound/writable properties and read-only input PASS')
}finally{await b?.close();await s.close()}
