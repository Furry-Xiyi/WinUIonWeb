import assert from 'node:assert/strict'
import { createServer } from 'vite'
const { chromium }=await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const fixture='virtual:teaching-tip-close'
const script=`import {createApp,h,ref} from 'vue'; import WinUIOnWeb,{TeachingTip} from '/src/index.ts';const app=createApp({setup(){const target=ref(null),opened=ref(false); window.fixture={open(){opened.value=true}};return()=>[h('button',{ref:target,id:'anchor',style:{position:'absolute',left:'500px',top:'350px',width:'80px',height:'32px'}},'Anchor'),h(TeachingTip,{Target:target.value,IsOpen:opened.value,'onUpdate:IsOpen':v=>opened.value=v,Title:'Teaching Tip',Subtitle:'Single hover layer'})]}});app.use(WinUIOnWeb);app.mount('#root');`
const server=await createServer({configFile:'vite.lib.config.ts',server:{host:'127.0.0.1',port:0,watch:null},plugins:[{name:'tip-close-fixture',resolveId(id){if(id===fixture)return '\0'+id},load(id){if(id==='\0'+fixture)return script},configureServer(dev){dev.middlewares.use('/tip-close',(_req,res)=>{res.setHeader('Content-Type','text/html');res.end('<!doctype html><html class="theme-light"><body><div id="root"></div><script type="module" src="/@id/'+fixture+'"></script></body></html>')})}}]})
await server.listen();const browser=await chromium.launch({channel:'msedge'})
try{
 for(const theme of ['light','dark']){
  const page=await browser.newPage({viewport:{width:1280,height:900},colorScheme:theme,reducedMotion:'reduce'});const errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/tip-close',{timeout:90000,waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.fixture)
  await page.evaluate(theme=>{document.documentElement.className='theme-'+theme;window.fixture.open()},theme)
  const button=page.locator('.teaching-tip-alternate-close-button.win-btn');await button.waitFor()
  const read=()=>button.evaluate(e=>{const p=e.querySelector('.win-button-content-presenter'),b=e.getBoundingClientRect(),r=p.getBoundingClientRect(),s=getComputedStyle(e),ps=getComputedStyle(p),after=getComputedStyle(e,'::after');const resolve=(name)=>{const x=document.createElement('span');x.style.backgroundColor='var(--TeachingTipAlternateCloseButtonBackground'+name+')';e.append(x);const c=getComputedStyle(x).backgroundColor;x.remove();return c};return {width:b.width,height:b.height,innerWidth:r.width,innerHeight:r.height,left:r.left-b.left,top:r.top-b.top,outer:s.backgroundColor,inner:ps.backgroundColor,after:after.content,hover:resolve('PointerOver'),pressed:resolve('Pressed'),clip:ps.backgroundClip}})
  const normal=await read();await button.hover();await page.waitForTimeout(250);const hover=await read();await page.mouse.down();await page.waitForTimeout(250);const pressed=await read();console.log(theme,normal,hover,pressed)
  for(const state of [normal,hover,pressed]){assert.equal(state.outer,'rgba(0, 0, 0, 0)');assert.equal(state.after,'none');assert.equal(state.width,40);assert.equal(state.height,40);assert.equal(state.innerWidth,32);assert.equal(state.innerHeight,32);assert.equal(state.left,4);assert.equal(state.top,4);assert.equal(state.clip,'padding-box')}
  assert.equal(hover.inner,hover.hover);assert.equal(pressed.inner,pressed.pressed);assert.notEqual(hover.inner,pressed.inner)
  await page.mouse.up();await button.waitFor({state:'hidden'});assert.deepEqual(errors,[]);await page.close()
 }
 console.log('PASS native 40 DIP hit area, inset 32 DIP single hover/pressed presenter and click-to-close in light/dark')
}finally{await browser.close();server.httpServer.close()}
