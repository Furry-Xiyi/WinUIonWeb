import assert from 'node:assert/strict';
import { createServer } from 'vite';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const fixture='virtual:virtual-list-window';
const script=`import {createApp,h,shallowRef,ref} from 'vue';import WinUIOnWeb,{ListView,ListBox} from '/src/index.ts';
const count=Number(new URL(location.href).searchParams.get('count')||1000);
const scenario=new URL(location.href).searchParams.get('scenario')||'plain';
const makeRows=()=>Array.from({length:count},(_,i)=>scenario==='variable'?h('div',{style:{height:(i%2?56:20)+'px'}},'Variable '+i):'Row '+i);
const items=shallowRef(scenario==='grouped'?[{Key:'G',Items:makeRows()}]:makeRows());
const type=new URL(location.href).searchParams.get('type')||'view';
let sel=ref(0);const control=ref(null);
const app=createApp({setup(){window.fixture={items,sel,control,change(){items.value=Array.from({length:500},(_,i)=>'Changed '+i);sel.value=0;}};return()=>h(type==='box'?ListBox:ListView,{ref:control,ItemsSource:items.value,Height:scenario==='unbounded'?undefined:400,Width:420,...(scenario==='header'?{Header:'Header marker'}:scenario==='reorder'?{CanReorderItems:true,AllowDrop:true}:scenario==='grouped'?{IsGrouped:true}:{}),SelectedIndex:sel.value,'onUpdate:SelectedIndex':i=>sel.value=i})}}); app.use(WinUIOnWeb);const start=performance.now();app.mount('#root');window.mountDuration=performance.now()-start;window.readyTime=performance.now();`;
const server=await createServer({configFile:'vite.lib.config.ts',cacheDir:'node_modules/.vite-virtual-list-window',server:{host:'127.0.0.1',port:0,watch:null},plugins:[{name:'list-window-fixture',resolveId(id){if(id===fixture)return '\0'+id},load(id){if(id==='\0'+fixture)return script},configureServer(dev){dev.middlewares.use('/list-window',(_req,res)=>{res.setHeader('Content-Type','text/html');res.end('<!doctype html><html class="theme-light"><body style="background:#f3f3f3"><div id="root"></div><script type="module" src="/@id/'+fixture+'"></script></body></html>')})}}]});
await server.listen();const browser=await chromium.launch({channel:'msedge',headless:true});const baseline=process.env.LIST_BASELINE==='1';
try{
for(const type of ['view','box']){
 const page=await browser.newPage({viewport:{width:1024,height:768},reducedMotion:'reduce'});const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 const t=performance.now();await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/list-window?type='+type+'&count=1000',{timeout:120000});await page.waitForFunction(()=>window.readyTime,{timeout:120000});
 const selector=type==='view'?'.win-list-item':'.win-list-box-item';const row=page.locator(selector);await row.first().waitFor();await page.waitForTimeout(150);
 let data=await page.evaluate(sel=>{const vp=document.querySelector('.win-scroll-viewer-viewport');return {rows:document.querySelectorAll(sel).length,nodes:document.querySelectorAll('*').length,extent:vp.scrollHeight,height:vp.clientHeight,mount:window.mountDuration,moduleReady:window.readyTime}},selector);
 const before=performance.now()-t;console.log(type,baseline?'baseline':'window',{...data,elapsed:Math.round(before)});
 const profile=await page.evaluate(async()=>{const vp=document.querySelector('.win-scroll-viewer-viewport');const gaps=[];let time=performance.now();for(let i=0;i<90;i++){await new Promise(requestAnimationFrame);let now=performance.now();gaps.push(now-time);time=now;vp.scrollTop=Math.min(vp.scrollHeight-vp.clientHeight,i*161)}await new Promise(requestAnimationFrame);gaps.sort((a,b)=>a-b);return {p50:gaps[Math.floor(gaps.length*.5)],p95:gaps[Math.floor(gaps.length*.95)],max:gaps.at(-1)}});console.log(type,'scroll frames',JSON.stringify(profile));
 if(!baseline){
  assert.ok(data.rows<120,type+' excessive rows');assert.ok(data.extent>30000,type+' broken extent');
  await page.evaluate(()=>{const v=document.querySelector('.win-scroll-viewer-viewport');v.scrollTop=v.scrollHeight-v.clientHeight});await page.waitForTimeout(130);
  assert.match(await row.last().innerText(),/Row 999/);assert.ok(await row.count()<120);
  await row.last().click();assert.equal(await page.evaluate(()=>window.fixture.sel.value),999);await page.keyboard.press('Home');await page.waitForTimeout(100);
  assert.equal(await page.evaluate(()=>window.fixture.sel.value),0);assert.match(await row.first().innerText(),/Row 0/);assert.ok(await row.count()<120);
  await page.keyboard.press('End');await page.waitForTimeout(120);assert.equal(await page.evaluate(()=>window.fixture.sel.value),999);assert.match(await row.last().innerText(),/Row 999/);
  if(type==='view'){await page.evaluate(()=>window.fixture.control.value.MakeVisible({Item:'Row 500',Bounds:{X:0,Y:0,Width:0,Height:0}}));await page.waitForTimeout(120);assert.ok((await row.allTextContents()).some(text=>text==='Row 500'));}
  await page.evaluate(()=>window.fixture.change());await page.waitForTimeout(130);assert.ok(await row.count()<120);assert.ok((await row.allTextContents()).some(s=>s.includes('Changed')));
 }
 assert.deepEqual(errors,[]);await page.close();
}
if(!baseline){
 for(const [type,scenario,count] of [['view','grouped',150],['view','reorder',150],['view','header',150],['view','plain',20],['box','plain',20],['box','unbounded',150],['view','variable',200],['box','variable',200]]){
  const page=await browser.newPage({viewport:{width:1024,height:768},reducedMotion:'reduce'});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/list-window?type='+type+'&count='+count+'&scenario='+scenario,{timeout:120000});await page.waitForFunction(()=>window.readyTime);
  const row=page.locator(type==='view'?'.win-list-item':'.win-list-box-item');await row.first().waitFor();await page.waitForTimeout(120);
  if(scenario==='variable'){
   assert.ok(await row.count()<100);
   await page.evaluate(()=>{const v=document.querySelector('.win-scroll-viewer-viewport');v.scrollTop=v.scrollHeight-v.clientHeight});await page.waitForTimeout(180);
   assert.match(await row.last().innerText(),/Variable 199/);
   const sz=await row.last().evaluate(el=>el.offsetHeight);const previous=await row.nth(await row.count()-2).evaluate(el=>el.offsetHeight);assert.notEqual(sz,previous);
  }else assert.equal(await row.count(),count);
  assert.deepEqual(errors,[]);console.log(type,scenario,'PASS');await page.close();
 }
}
}finally{await browser.close();await server.close()}
