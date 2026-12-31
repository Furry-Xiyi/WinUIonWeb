import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1100,height:850}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/window-password-fixture.html')
 await p.locator('#bounds').waitFor();await p.waitForFunction(()=>document.querySelector('#bounds').textContent==='1100x850|true')
 await p.setViewportSize({width:950,height:720});await p.waitForFunction(()=>document.querySelector('#size').textContent==='950x720|950')
 assert.equal(await p.locator('#bounds').innerText(),'950x720|true')
 // Headless tabs may all report visible. Validate the exact browser event-to-XAML
 // wiring without claiming native OS visibility for this synthetic event.
 await p.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=> 'hidden'});document.dispatchEvent(new Event('visibilitychange'))})
 assert.equal(await p.locator('#visibility').innerText(),'false|false')
 await p.evaluate(()=>{delete document.visibilityState;document.dispatchEvent(new Event('visibilitychange'))})
 assert.equal(await p.locator('#visibility').innerText(),'true|true')
 assert.equal(await p.locator('#mode').innerText(),'Hidden|false')
 assert.equal(await p.locator('#explicit input').getAttribute('type'),'text')
 assert.equal(await p.locator('#default input').getAttribute('type'),'password')
 await p.locator('#toggle').click();assert.equal(await p.locator('#mode').innerText(),'Peek|true')
 await p.locator('#legacy input').click();await p.keyboard.type('synthetic');await p.locator('#legacy .win-password-reveal').waitFor()
 await p.locator('#api').click();assert.equal(await p.locator('#mode').innerText(),'Hidden|false')
 assert.equal(await p.locator('#legacy .win-password-reveal').count(),0)
 await p.locator('#unmount').click();await p.setViewportSize({width:800,height:700});assert.deepEqual(errors,[])
 console.log('Window actual viewport resize, visibility event dispatch and cleanup, PasswordBox legacy/modern precedence, real reveal button and writable alias PASS')
}finally{await b?.close();await s.close()}
