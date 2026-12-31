import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1100,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/scroll-snap-fixture.html')
 const v=p.locator('#vertical .win-scroll-viewer-viewport'),h=p.locator('#horizontal .win-scroll-viewer-viewport')
 await v.waitFor();const css=await v.evaluate(el=>({type:getComputedStyle(el).scrollSnapType,align:getComputedStyle(el.querySelector('.win-stack-panel > div')).scrollSnapAlign}));console.log(css);assert.equal(css.type,'y mandatory');assert.equal(css.align,'start none')
 await v.hover();await p.mouse.wheel(0,84);await p.waitForFunction(()=>Math.abs(document.querySelector('#vertical .win-scroll-viewer-viewport').scrollTop-100)<2)
 await h.evaluate(el=>{el.scrollLeft=87});await p.waitForFunction(()=>Math.abs(document.querySelector('#horizontal .win-scroll-viewer-viewport').scrollLeft-95)<2)
 await p.locator('#measure').click();const report=JSON.parse(await p.locator('#result').innerText());console.log(report);assert.deepEqual(report.regular,{Interval:100,Offset:0});assert.deepEqual(report.near.slice(0,3),[0,100,200]);assert.deepEqual(report.center.slice(0,3),[45,145,245]);assert.deepEqual(report.far.slice(0,3),[90,190,290]);assert.deepEqual(report.horizontal.slice(0,3),[45,145,245])
 await p.locator('#space').click();await p.waitForFunction(()=>Number(document.querySelector('#changes').textContent)>0);await p.locator('#measure').click();assert.equal(JSON.parse(await p.locator('#result').innerText()).regular.Interval,110)
 await p.locator('#off').click();assert.equal(await v.evaluate(el=>getComputedStyle(el).scrollSnapType),'none');await v.evaluate(el=>{el.scrollTop=37});await p.waitForFunction(()=>document.querySelector('#vertical .win-scroll-viewer-viewport').scrollTop===37)
 await p.locator('#api').click();const changed=await v.evaluate(el=>({type:getComputedStyle(el).scrollSnapType,align:getComputedStyle(el.querySelector('.win-stack-panel > div')).scrollSnapAlign,stop:getComputedStyle(el.querySelector('.win-stack-panel > div')).scrollSnapStop}));assert.deepEqual(changed,{type:'y mandatory',align:'center none',stop:'always'})
 await p.locator('#optional').click();const optional=await v.evaluate(el=>({type:getComputedStyle(el).scrollSnapType,align:getComputedStyle(el.querySelector('.win-stack-panel > div')).scrollSnapAlign,stop:getComputedStyle(el.querySelector('.win-stack-panel > div')).scrollSnapStop}));assert.ok(['y','y proximity'].includes(optional.type));assert.equal(optional.align,'end none');assert.equal(optional.stop,'always')
 await v.evaluate(el=>{el.scrollTop=102});await p.waitForFunction(()=>Math.abs(document.querySelector('#vertical .win-scroll-viewer-viewport').scrollTop-100)<2)
 assert.deepEqual(errors,[]);console.log('Actual native CSS vertical wheel snap, horizontal center snap, runtime modes, measured StackPanel regular/irregular metrics and geometry event PASS')
}finally{await b?.close();await s.close()}
