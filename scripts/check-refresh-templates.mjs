import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1100,height:1000},hasTouch:true}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/refresh-templates-fixture.html')
 const section=id=>p.locator('#'+id+' .refresh-container-content-presenter')
 await section('selector').waitFor();assert.equal(await section('selector').locator('.normal-content').innerText(),'Alpha');assert.equal(await section('template').innerText(),'Alpha');assert.equal(await section('nested-template').locator('.nested-label').innerText(),'Alpha');assert.equal(await section('inline').innerText(),'Inline content');assert.equal(await section('plain').innerText(),'Plain content')
 const nestedViewport=section('nested-template').locator('.win-scroll-viewer-viewport');await nestedViewport.evaluate(e=>{e.scrollTop=40;e.__retained=true});assert.equal(await nestedViewport.evaluate(e=>e.scrollTop),40);await p.locator('#change').click();await p.waitForTimeout(100);console.log('updated contents',await section('selector').innerText(),await section('selector').locator('.normal-content,.important-content').evaluateAll(ns=>ns.map(n=>({cls:n.className,text:n.textContent}))),await section('template').innerText());assert.equal(await section('selector').locator('.important-content').innerText(),'Beta');assert.equal(await section('template').innerText(),'Beta');assert.equal(await section('nested-template').locator('.nested-label').innerText(),'Beta');assert.deepEqual(await nestedViewport.evaluate(e=>({retained:e.__retained,scroll:e.scrollTop})),{retained:true,scroll:40})
 const frames=await section('selector').evaluate(el=>el.getAnimations({subtree:true}).flatMap(a=>a.effect?.getKeyframes().map(k=>k.transform).filter(Boolean)??[]));assert.ok(frames.some(f=>f.includes('25px')))
 await p.locator('#api').click();assert.equal(await section('selector').locator('.normal-content').innerText(),'Gamma')
 await p.locator('#request').click();assert.equal(await p.locator('#count').innerText(),'1')
 // Touch a real templated viewport and drag past refresh threshold.
 await p.waitForTimeout(500);const viewport=section('selector').locator('.win-scroll-viewer-viewport');await viewport.scrollIntoViewIfNeeded();
 const box=await viewport.boundingBox();const cdp=await p.context().newCDPSession(p);const x=Math.round(box.x+box.width/2),y=Math.round(box.y+12)
 const touch=(type,dy=0)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:y+dy,id:1}]})
 await touch('touchStart');for(const dy of [12,24,38,50,64,80,94,105])await touch('touchMove',dy);console.log('pull geometry',await viewport.evaluate(e=>({touchAction:getComputedStyle(e).touchAction,scroll:e.scrollTop,transform:getComputedStyle(e.closest('.refresh-container-content-presenter')).transform})));await touch('touchEnd')
 await p.waitForFunction(()=>document.querySelector('#count')?.textContent==='2')
 assert.deepEqual(errors,[]);console.log('RefreshContainer data and selector templates, real incoming transition, writable Content, RequestRefresh and CDP touch on new viewport PASS')
}finally{await b?.close();await s.close()}
