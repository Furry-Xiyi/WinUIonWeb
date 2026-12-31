import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {join} from 'node:path'
import os from 'node:os'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const fixture='virtual:items-view-perf'
const script=`import {createApp,h,ref,resolveComponent} from 'vue';import WinUIOnWeb from '/src/index.ts';
const data=ref(Array.from({length:1200},(_,i)=>({id:i,title:'Item '+i}))), view=ref(null);
const app=createApp({setup(){window.fixture={data,get view(){return view.value}};return()=>{const c=resolveComponent; const grid=location.search.includes('grid'),flow=location.search.includes('flow'); return h(c('ItemsView'),{ref:view,Height:450,Width:600,ItemsSource:data.value,Layout:flow?{Type:'LinedFlowLayout',LineHeight:36,LineSpacing:2,MinItemSpacing:2}:grid?{Type:'UniformGridLayout',MinItemWidth:120,MinItemHeight:36,MinColumnSpacing:2,MinRowSpacing:2}:{Type:'StackLayout',Spacing:2},SelectionMode:'Extended'},{default:()=>h(c('ItemsView').ItemTemplate,null,{default:()=>h(c('DataTemplate'),null,{default:()=>h(c('ItemContainer'),{Height:36,Width:grid||flow?120:560,...(location.search.includes('fallback')?{Margin:'0'}:{})},{default:()=>h(c('TextBlock'),{Text:'{x:Bind title}'})})})})})}}});app.use(WinUIOnWeb);app.mount('#root');`
const server=await createServer({configFile:'vite.lib.config.ts',cacheDir:join(os.tmpdir(),'wow-items-view-perf-'+process.pid),server:{host:'127.0.0.1',port:0,watch:null},plugins:[{name:'items-view-perf-fixture',resolveId(id){if(id===fixture)return '\0'+id},load(id){if(id==='\0'+fixture)return script},configureServer(dev){dev.middlewares.use('/items-view-perf',(_req,res)=>{res.setHeader('Content-Type','text/html');res.end('<!doctype html><html class="theme-light"><body><div id="root"></div><script type="module" src="/@id/'+fixture+'"></script></body></html>')})}}]})
await server.listen()
const browser=await chromium.launch({channel:'msedge',headless:true})
try{
 for(const mode of (process.env.PAIRED?['fallback','virtual']:process.env.GRID?['grid','flow']:['virtual'])) { const page=await browser.newPage({viewport:{width:1000,height:700},reducedMotion:'reduce'});const errors=[];page.on('pageerror',e=>errors.push(e.message));const start=Date.now();await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/items-view-perf?'+mode,{timeout:120000,waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.querySelectorAll('.win-items-view-repeater > *').length>0,{},{timeout:60000});
 await page.waitForTimeout(300);const port=page.locator('.win-scroll-presenter').first();const init=await port.evaluate(el=>({h:el.clientHeight,extent:el.scrollHeight,rendered:el.querySelector('.win-items-view-repeater').children.length,nodes:el.querySelectorAll('*').length,first:el.querySelector('.win-items-view-repeater').firstElementChild?.textContent}));
 const cdp=await page.context().newCDPSession(page);await cdp.send('Performance.enable');const snapshot=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));const before=await snapshot(); const sample=await port.evaluate(async(el,step)=>{const samples=[];let prev=performance.now(),max=0;for(let i=0;i<80;i++){await new Promise(r=>requestAnimationFrame(r));const now=performance.now();samples.push(now-prev);prev=now;el.scrollTop=Math.min(el.scrollHeight-el.clientHeight,i*step);max=Math.max(max,el.querySelector('.win-items-view-repeater').children.length)}const s=samples.slice(1).sort((a,b)=>a-b);return {p50:s[Math.floor(s.length*.5)],p95:s[Math.floor(s.length*.95)],max:Math.max(...s),missed:s.filter(t=>t>25).length,realized:max,offset:el.scrollTop}},Number(process.env.SCROLL_STEP??48));
 const after=await snapshot(); console.log(JSON.stringify({mode,init,sample,scriptMs:(after.ScriptDuration-before.ScriptDuration)*1000,layoutMs:(after.LayoutDuration-before.LayoutDuration)*1000,taskMs:(after.TaskDuration-before.TaskDuration)*1000,load:Date.now()-start,errors}));assert.deepEqual(errors,[]);assert.equal(init.first,'Item 0');assert.ok(init.extent>(mode==='grid'||mode==='flow'?8000:40000));
 if(!process.env.BASELINE&&mode!=='fallback'){assert.ok(init.rendered<(mode!=='virtual'?320:100));assert.ok(sample.realized<(mode!=='virtual'?320:100));await page.evaluate(()=>window.fixture.view.Select(17));await port.evaluate(el=>{el.scrollTop=el.scrollHeight*.7});await page.waitForTimeout(220);assert.ok(await port.evaluate(el=>[...el.querySelectorAll('[data-items-view-index]')].some(n=>Number(n.dataset.itemsViewIndex)>600)));await port.evaluate(el=>el.scrollTop=0);await page.waitForTimeout(250);assert.equal(await page.locator('[data-items-view-index="17"]').getAttribute('aria-selected'),'true');await page.evaluate(()=>document.querySelector('.win-items-view-repeater [tabindex="0"]')?.focus({preventScroll:true}));await page.keyboard.press('End');await page.waitForTimeout(250);assert.match(await page.evaluate(()=>document.activeElement.textContent),/Item 1199/);assert.ok(await port.evaluate(el=>el.scrollTop)>(mode!=='virtual'?8000:44000));} await page.close(); }
}finally{await browser.close();await server.close()}







