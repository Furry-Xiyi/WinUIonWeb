import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1000,height:800}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/incremental-loading-fixture.html')
 const list=p.locator('#list'),grid=p.locator('#grid');await list.locator('.win-list-item').first().waitFor();assert.equal(await list.locator('.win-list-item').count(),24)
 assert.equal(await grid.locator('.win-grid-item').count(),24)
 const scrollEnd=el=>el.evaluate(e=>{const vp=e.querySelector('.win-scroll-viewer-viewport');vp.scrollTop=vp.scrollHeight;vp.scrollLeft=vp.scrollWidth;vp.dispatchEvent(new Event('scroll'))})
 await p.waitForTimeout(250);assert.equal(await p.locator('#list-requests').innerText(),'')
 await scrollEnd(list);await p.waitForFunction(()=>document.querySelectorAll('#list .win-list-item').length>24)
 const lreq=Number((await p.locator('#list-requests').innerText()).split(',')[0]);assert.ok(lreq>0&&lreq<=12,lreq)
 await scrollEnd(grid);await p.waitForTimeout(250);assert.equal(await p.locator('#grid-requests').innerText(),'')
 await p.locator('#manual').click();await p.waitForFunction(()=>Number(document.querySelector('#manual-result').innerText)>0)
 const gCount=await grid.locator('.win-grid-item').count();const gReq=(await p.locator('#grid-requests').innerText()).split(',').map(Number)
 console.log('manual',gReq,gCount,await grid.evaluate(e=>{const vp=e.querySelector('.win-scroll-viewer-viewport');return {w:vp.clientWidth,h:vp.clientHeight,sw:vp.scrollWidth,sh:vp.scrollHeight}}));assert.equal(gReq.length,1);assert.equal(Number(await p.locator('#manual-result').innerText()),2*(gCount-24));assert.ok(gCount>24)
 await p.locator('#edge').click();await scrollEnd(grid);await p.waitForFunction(()=>document.querySelectorAll('#grid .win-grid-item').length>24&&document.querySelector('#grid-requests').innerText.includes(','))
 for(let i=0;i<10;i++){if(await grid.locator('.win-grid-item').count()>=100)break;await scrollEnd(grid);await p.waitForTimeout(220)}
 assert.equal(await grid.locator('.win-grid-item').count(),100);const final=await p.locator('#grid-requests').innerText();await scrollEnd(grid);await p.waitForTimeout(250);assert.equal(await p.locator('#grid-requests').innerText(),final)
 await p.waitForTimeout(300);assert.equal(await p.locator('#stall-count').innerText(),'1');await p.locator('#retry').click();await p.waitForTimeout(200);assert.equal(await p.locator('#stall-count').innerText(),'2');assert.equal(await p.locator('#stalled .win-list-item').count(),1);assert.deepEqual(errors,[]);console.log('ListView/GridView actual async loader, page-sized requests, edge vs none, coalesced manual load, exhaustion PASS',{lreq,gReq,final})
}finally{await b?.close();await s.close()}
