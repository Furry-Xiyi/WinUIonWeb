import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1100,height:850}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/flipview-values-fixture.html')
 const root=p.locator('#flip'),track=root.locator('.flip-view-track'),selected=()=>root.locator('[aria-selected=true]').innerText()
 await root.waitFor();assert.equal(await selected(),'Beta')
 await p.locator('#next').click();assert.equal(await selected(),'Gamma');assert.equal(await p.locator('#result').innerText(),'c');assert.equal(await track.evaluate(el=>getComputedStyle(el).transitionDuration),'0s')
 await p.locator('#api').click();assert.equal(await selected(),'Alpha');assert.equal(await p.locator('#result').innerText(),'a')
 // Non-mouse pointer movement navigates the actual touch gesture path.
 const box=await root.boundingBox();await root.evaluate((el,b)=>{for(const [type,x] of [['pointerdown',b.x+170],['pointermove',b.x+50],['pointerup',b.x+50]])el.dispatchEvent(new PointerEvent(type,{pointerId:5,pointerType:'touch',clientX:x,clientY:b.y+50,bubbles:true,cancelable:true,buttons:type==='pointerup'?0:1}))},box)
 assert.equal(await selected(),'Beta');assert.notEqual(await track.evaluate(el=>getComputedStyle(el).transitionDuration),'0s')
 await p.locator('#flipall').click();assert.equal(await selected(),'Gamma');assert.notEqual(await track.evaluate(el=>getComputedStyle(el).transitionDuration),'0s')
 await p.locator('#missing').click();assert.equal(await root.locator('[aria-selected=true]').count(),0);assert.equal(await track.evaluate(el=>getComputedStyle(el).visibility),'hidden')
 await p.locator('#set').click();assert.equal(await selected(),'Beta');assert.equal(await track.evaluate(el=>getComputedStyle(el).visibility),'visible')
 assert.equal(await p.locator('#plain [aria-selected=true]').innerText(),'Plain A');assert.deepEqual(errors,[])
 console.log('FlipView actual member path, bound and writable selected value, no-match clear, programmatic vs touch animations and normal default PASS')
}finally{await b?.close();await s.close()}
