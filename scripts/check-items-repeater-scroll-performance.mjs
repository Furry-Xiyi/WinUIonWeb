import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {resolve,extname,sep} from 'node:path'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const script=`import {createApp,h,ref,resolveComponent} from 'vue';import WinUIOnWeb from '/index.js';
const layout=ref(new URLSearchParams(location.search).get('mode')??'stack'), data=ref(Array.from({length:2000},(_,i)=>({id:i,title:'Item '+i,detail:'Description for item '+i}))), repeater=ref(null);
const app=createApp({setup(){window.fixture={layout,data,get repeater(){return repeater.value}};return()=>{
 const c=resolveComponent; const grid=layout.value==='grid';
 return h(c('ScrollViewer'),{Height:500,Width:840,VerticalScrollMode:'Auto',VerticalScrollBarVisibility:'Auto',HorizontalScrollMode:'Disabled'}, {default:()=>[h(c('ItemsRepeater'),{ref:repeater,ItemsSource:data.value,Layout:grid?{Type:'UniformGridLayout',MinItemWidth:128,MinItemHeight:80,MinRowSpacing:4,MinColumnSpacing:4}:{Type:'StackLayout',Spacing:4}}, {default:()=>[h(c('DataTemplate'),null,{default:()=>h(c('Border'),{Height:grid?80:52,Width:grid?128:undefined,Background:'{ThemeResource CardBackgroundFillColorDefaultBrush}',BorderBrush:'{ThemeResource CardStrokeColorDefaultBrush}',BorderThickness:1,CornerRadius:4,Padding:6},{default:()=>h(c('StackPanel'),{Spacing:2},{default:()=>[h(c('TextBlock'),{Text:'{x:Bind title}'}),h(c('TextBlock'),{Text:'{x:Bind detail}',FontSize:12})]})})})]})]})}}});app.use(WinUIOnWeb);app.mount('#root');`
const dist=resolve('dist-lib');const server=createServer(async(req,res)=>{try{const p=new URL(req.url,'http://localhost').pathname;if(p==='/repeater-perf')return res.writeHead(200,{'Content-Type':'text/html'}).end('<!doctype html><html class="theme-light"><head><link rel="stylesheet" href="/style.css"><script type="importmap">{"imports":{"vue":"/vue.mjs","mathlive/ssr":"/math.mjs"}}</script></head><body><div id="root"></div><script type="module" src="/fixture.mjs"></script></body></html>');if(p==='/fixture.mjs')return res.writeHead(200,{'Content-Type':'text/javascript'}).end(script);let file=resolve(dist,'.'+p);if(p==='/vue.mjs')file=resolve('node_modules/vue/dist/vue.esm-browser.prod.js');else if(p==='/math.mjs')file=resolve('node_modules/mathlive/mathlive-ssr.min.mjs');else if(!file.startsWith(dist+sep))throw Error('outside dist');const type={'.css':'text/css','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'}[extname(file)]??'text/javascript';const bytes=await readFile(file);res.writeHead(200,{'Content-Type':type}).end(bytes)}catch{res.writeHead(404).end()}})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const browser=await chromium.launch({channel:'msedge',headless:true})
try{
 const url='http://127.0.0.1:'+server.address().port+'/repeater-perf'
 for(const mode of ['stack','grid']) {
  const page=await browser.newPage({viewport:{width:1200,height:760},reducedMotion:'reduce'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url+'?mode='+mode);await page.waitForFunction(()=>window.fixture&&document.querySelectorAll('.win-items-repeater-element').length>0,{},{timeout:60000});
  await page.waitForTimeout(600)
  const port=page.locator('.win-scroll-viewer-viewport').first();
  const initial=await port.evaluate(el=>({height:el.clientHeight,extent:el.scrollHeight,rendered:el.querySelectorAll('.win-items-repeater-element').length,text:el.querySelector('.win-items-repeater-element')?.textContent}));
  assert.ok(initial.extent>5000,JSON.stringify(initial));assert.ok(initial.rendered<400,JSON.stringify(initial));assert.ok(initial.text?.includes('Item 0'),JSON.stringify(initial));
  const cdp=await page.context().newCDPSession(page);await cdp.send('Performance.enable'); const metrics=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
  const before=await metrics();
  const sample=await port.evaluate(async(el)=>{const samples=[],long=[];let maxRealized=0;const po=new PerformanceObserver(l=>long.push(...l.getEntries().map(e=>e.duration)));po.observe({entryTypes:['longtask']});let prev=performance.now();const start=prev;for(let i=0;i<96;i++){await new Promise(r=>requestAnimationFrame(r));const now=performance.now();samples.push(now-prev);prev=now;el.scrollTop=Math.min(el.scrollHeight-el.clientHeight, i*65);maxRealized=Math.max(maxRealized,el.querySelectorAll('.win-items-repeater-element').length)}await new Promise(r=>requestAnimationFrame(r));po.disconnect();const s=samples.slice(1).sort((a,b)=>a-b);const p=q=>s[Math.min(s.length-1,Math.floor(s.length*q))];return{elapsed:performance.now()-start,p50:p(.50),p95:p(.95),max:Math.max(...s),missed:s.filter(t=>t>25).length,longTasks:long.length,longTaskMs:long.reduce((a,b)=>a+b,0),maxRealized,offset:el.scrollTop}})
  const after=await metrics();const delta={};for(const k of ['LayoutCount','RecalcStyleCount','LayoutDuration','RecalcStyleDuration','ScriptDuration','TaskDuration']) delta[k]=after[k]-before[k];
  console.log(mode,JSON.stringify({initial,sample,delta}));assert.ok(sample.offset>3000);assert.ok(sample.maxRealized<400);
  const check=()=>port.evaluate(el=>{const rows=[...el.querySelectorAll('.win-items-repeater-element')];return{indices:rows.map(x=>Number(x.dataset.index)),text:rows.every(x=>x.textContent.includes('Item '+x.dataset.index)),viewport:el.scrollTop}})
  const outcome=await check();assert.ok(outcome.text);assert.ok(Math.max(...outcome.indices)>50);await port.evaluate(e=>{e.scrollTop=0});await page.waitForTimeout(180);assert.equal((await check()).indices[0],0);assert.deepEqual(errors,[]);await page.close()
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
