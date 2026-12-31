import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {resolve,extname,sep} from 'node:path'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const script=`import {createApp,h,ref,resolveComponent} from 'vue';import WinUIOnWeb from '/index.js';
const params=new URLSearchParams(location.search), mode=params.get('mode'), data=ref(Array.from({length:2000},(_,i)=>'Item '+i)), refCtl=ref(null);
const app=createApp({setup(){window.fixture={data,get ctl(){return refCtl.value}};return()=>h('div',{style:{margin:'240px 200px'}},[h(resolveComponent(mode==='asb'?'AutoSuggestBox':'ComboBox'),{ref:refCtl,Width:280,ItemsSource:data.value,...(mode==='asb'?{PlaceholderText:'Search'}:{SelectedIndex:1000,IsEditable:mode==='editable'})})])}});app.use(WinUIOnWeb);app.mount('#root');`
const dist=resolve('dist-lib');const server=createServer(async(req,res)=>{try{const p=new URL(req.url,'http://localhost').pathname;if(p==='/popup-perf')return res.writeHead(200,{'Content-Type':'text/html'}).end('<!doctype html><html class="theme-light"><head><link rel="stylesheet" href="/style.css"><script type="importmap">{"imports":{"vue":"/vue.mjs","mathlive/ssr":"/math.mjs"}}</script></head><body><div id="root"></div><script type="module" src="/fixture.mjs"></script></body></html>');if(p==='/fixture.mjs')return res.writeHead(200,{'Content-Type':'text/javascript'}).end(script);let file=resolve(dist,'.'+p);if(p==='/vue.mjs')file=resolve('node_modules/vue/dist/vue.esm-browser.prod.js');else if(p==='/math.mjs')file=resolve('node_modules/mathlive/mathlive-ssr.min.mjs');else if(!file.startsWith(dist+sep))throw Error('outside dist');const type={'.css':'text/css','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'}[extname(file)]??'text/javascript';const bytes=await readFile(file);res.writeHead(200,{'Content-Type':type}).end(bytes)}catch{res.writeHead(404).end()}})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const browser=await chromium.launch({channel:'msedge',headless:true})
try{
  for(const mode of ['combo','asb','editable']){
    const page=await browser.newPage({viewport:{width:1200,height:800},reducedMotion:'reduce'});
    const errors=[]; page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:'+server.address().port+'/popup-perf?mode='+mode);await page.waitForFunction(()=>window.fixture?.ctl);
    const start=Date.now();
    if(mode==='combo') await page.locator('.win-combo-btn').first().click();else if(mode==='editable') await page.locator('.win-combo-drop-down-button').click();else {const input=page.locator('input').first();await input.fill('item');}
    const port=page.locator(mode==='asb'?'.win-asb-popup .win-scroll-viewer-viewport':'.win-combo-flyout .win-scroll-viewer-viewport').first();
    await port.waitFor({timeout:60000});
    await page.waitForFunction(()=>document.querySelectorAll('[role=option]').length>0);
    await page.waitForTimeout(200);
    const opened=Date.now()-start;
    const initial=await port.evaluate(el=>({height:el.clientHeight,extent:el.scrollHeight,offset:el.scrollTop,rendered:el.querySelectorAll('[role=option]').length,first:el.querySelector('[role=option]')?.textContent,centered:[...el.querySelectorAll('[role=option]')].find(x=>x.getAttribute('aria-selected')==='true')?.getBoundingClientRect().top}));
    if(mode==='combo'){ await page.keyboard.press('ArrowDown');await page.waitForTimeout(60); await page.keyboard.press('End');await page.waitForTimeout(80); const focused=await page.evaluate(()=>document.activeElement?.textContent);assert.ok(focused?.includes('Item 1999'),String(focused)); await page.keyboard.press('Home');await page.waitForTimeout(80);assert.ok((await page.evaluate(()=>document.activeElement?.textContent))?.includes('Item 0')); }
    const scroll=await port.evaluate(async el=>{const samples=[];let prev=performance.now();for(let i=0;i<60;i++){await new Promise(r=>requestAnimationFrame(r));let now=performance.now();samples.push(now-prev);prev=now;el.scrollTop=Math.min(el.scrollHeight-el.clientHeight,el.scrollTop+75)}return {p95:samples.sort((a,b)=>a-b)[Math.floor(.95*samples.length)],max:Math.max(...samples),rendered:el.querySelectorAll('[role=option]').length}});
    await port.evaluate(el=>el.scrollTop=el.scrollHeight-el.clientHeight);await page.waitForTimeout(150);
    const last=await port.locator('[role=option]').last().textContent();
    assert.ok(last.includes('Item 1999'),String(last)); if(process.env.CANDIDATE) assert.ok(initial.rendered<100,JSON.stringify(initial));
    await port.locator('[role=option]').last().click();await page.waitForTimeout(200);
    console.log(JSON.stringify({mode,opened,initial,scroll,last,errors}));
    assert.deepEqual(errors,[]);await page.close();
  }
}finally{await browser.close();await new Promise(r=>server.close(r))}
