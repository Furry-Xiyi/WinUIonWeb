import assert from 'node:assert/strict';
import { createServer } from 'vite'; import vue from '@vitejs/plugin-vue';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright');
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0},optimizeDeps:{include:['vue']}});await server.listen();
let browser;
try{
 browser=await chromium.launch({channel:'msedge',args:['--enable-features=ElasticOverscroll,OverscrollEffectOnNonRootScrollers']});
 const page=await browser.newPage({viewport:{width:1200,height:900},hasTouch:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/native-scroll-fixture.html',{waitUntil:'domcontentloaded',timeout:90000});
 for(const sel of ['#viewer .win-scroll-viewer-viewport','#view .win-scroll-presenter']){
  const loc=page.locator(sel).first();await loc.waitFor();await page.waitForTimeout(300);
  const read=()=>loc.evaluate(e=>({x:e.scrollLeft,y:e.scrollTop,mx:e.scrollWidth-e.clientWidth,my:e.scrollHeight-e.clientHeight,bx:getComputedStyle(e).overscrollBehaviorX,by:getComputedStyle(e).overscrollBehaviorY,ta:getComputedStyle(e).touchAction}));
  const a=await read();console.log(sel,a);assert.ok(a.mx>500&&a.my>500);assert.equal(a.bx,'contain');assert.equal(a.by,'contain');
  const box=await loc.boundingBox();await page.mouse.move(box.x+100,box.y+100);await page.mouse.wheel(180,210);await page.waitForTimeout(600);const b=await read();assert.ok(b.x>=160&&b.y>=190,JSON.stringify(b));
  await loc.evaluate(e=>{e.scrollLeft=e.scrollWidth;e.scrollTop=e.scrollHeight});await page.waitForTimeout(200);await page.mouse.wheel(300,300);await page.waitForTimeout(600);const c=await read();assert.equal(c.x,c.mx);assert.equal(c.y,c.my);
  await page.mouse.wheel(-320,-320);await page.waitForTimeout(600);const d=await read();assert.ok(d.x<c.x&&d.y<c.y);console.log('native wheel',b,c,d);
 }
 const inner=page.locator('#inner .win-scroll-viewer-viewport').first(); await inner.waitFor();
 const chain=()=>inner.evaluate(e=>getComputedStyle(e).overscrollBehaviorY);
 assert.equal(await chain(),'contain');await inner.evaluate(e=>e.scrollTop=e.scrollHeight);await page.waitForTimeout(350);assert.equal(await chain(),'auto');
 const outer=page.locator('#outer .win-scroll-viewer-viewport').first();await inner.hover();await page.mouse.wheel(0,180);await page.waitForTimeout(500);assert.ok(await outer.evaluate(e=>e.scrollTop)>0);
 // Horizontal input is routed entirely by Chromium. A regular vertical
 // wheel keeps its native axis and scrolls the vertical parent, not a
 // JavaScript-converted horizontal destination.
 for (const [id, type] of [['viewer','viewer'],['view','presenter'],['never','viewer']]) {
  const child=page.locator(id==='never'?'#h-never-inner .win-scroll-viewer-viewport':`#h-inner-${id} .win-scroll-${type==='viewer'?'viewer-viewport':'presenter'}`).first();
  const parent=page.locator(id==='never'?'#h-never-outer .win-scroll-viewer-viewport':`#h-outer-${id} .win-scroll-viewer-viewport`).first();
  await child.waitFor();await child.hover();await page.waitForTimeout(300);
  await page.evaluate(()=>{window.__wheelCanceled=[];window.addEventListener('wheel',e=>window.__wheelCanceled.push(e.defaultPrevented),{passive:true})});
  await page.mouse.wheel(140,0);await page.waitForTimeout(500);
  assert.ok(await child.evaluate(e=>e.scrollLeft)>100,`${id} native horizontal wheel`);
  assert.equal(await parent.evaluate(e=>e.scrollTop),0,`${id} parent remains still`);
  await child.evaluate(e=>{e.scrollLeft=0});await page.waitForTimeout(400);
  await page.mouse.wheel(0,140);await page.waitForTimeout(500);
  assert.equal(await child.evaluate(e=>e.scrollLeft),0,`${id} no remapped scroll`);
  assert.ok(await parent.evaluate(e=>e.scrollTop)>0,`${id} native vertical wheel`);
  await parent.evaluate(e=>e.scrollTop=0);await page.waitForTimeout(400);await child.hover()
  for(let i=0;i<5;i++){await page.mouse.wheel(60,0);await page.waitForTimeout(20)}
  await page.waitForTimeout(700);
  const burst=await child.evaluate(e=>e.scrollLeft);
  assert.ok(burst>=280,`${id} native burst ${burst}`);
  await page.mouse.wheel(-160,0);await page.waitForTimeout(600);
  assert.ok(await child.evaluate(e=>e.scrollLeft)<burst,`${id} reverse`);
  assert.ok((await page.evaluate(()=>window.__wheelCanceled)).every(x=>!x),`${id} wheel not intercepted`);
  console.log('PASS native-only child scrolling:',id,burst);
 }
 assert.deepEqual(errors,[]);console.log('PASS native two-axis wheel, clamping/reverse, nested chaining and no page errors. Elastic compositor pixels/physical touchpad not claimed.');
}finally{await browser?.close();await server.close()}
