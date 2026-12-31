import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1100,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/frozen-scroll-headers-fixture.html')
 const root=p.locator('#scroll'),read=()=>root.evaluate(el=>{const bounds=q=>{const r=el.querySelector(q).getBoundingClientRect();return [r.x,r.y,r.width,r.height]},port=el.querySelector('.win-scroll-viewer-viewport');return {port:bounds('.win-scroll-viewer-viewport'),corner:bounds('.viewer-frozen-corner'),top:bounds('.viewer-frozen-top-track'),left:bounds('.viewer-frozen-left-track'),data:bounds('.scroll-content'),offset:[port.scrollLeft,port.scrollTop],barV:bounds('.viewer-scrollbar-host-vertical'),barH:bounds('.viewer-scrollbar-host-horizontal')}})
 await root.waitFor();const before=await read();console.log(before)
 assert.ok(Math.abs(before.port[0]-before.corner[0]-60)<1);assert.ok(Math.abs(before.port[1]-before.corner[1]-30)<1)
 await p.locator('#move').click();await p.waitForFunction(()=>{const x=document.querySelector('#scroll .win-scroll-viewer-viewport');return x.scrollLeft===100&&x.scrollTop===120})
 const after=await read();console.log(after);assert.deepEqual(after.corner,before.corner);assert.deepEqual(after.port,before.port)
 assert.equal(after.top[0],before.top[0]-100);assert.equal(after.top[1],before.top[1]);assert.equal(after.left[0],before.left[0]);assert.equal(after.left[1],before.left[1]-120)
 assert.ok(Math.abs(after.barV[1]-after.port[1]-1)<2);assert.ok(Math.abs(after.barH[0]-after.port[0]-1)<2)
 await p.locator('#replace').click();assert.equal(await root.locator('.viewer-frozen-corner').innerText(),'New corner')
 assert.equal(await p.locator('#plain .viewer-frozen-corner').count(),0)
 assert.equal(await p.locator('#plain .win-scroll-viewer-viewport').evaluate(el=>el.clientWidth),360)
 assert.deepEqual(errors,[]);console.log('Actual ScrollViewer corner fixed, top horizontal only, left vertical only, measured scrollbar geometry, replace API, plain unaffected PASS')
}finally{await b?.close();await s.close()}
