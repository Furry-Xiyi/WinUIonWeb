import assert from 'node:assert/strict'
import {createServer} from 'vite'
import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:null},optimizeDeps:{noDiscovery:true,include:['vue']}})
await server.listen()
let browser
try {
 browser=await chromium.launch({channel:'msedge',headless:true})
 for(const mode of (process.env.GRID_TREE_MODES??'grid,tree').split(',')){
  const page=await browser.newPage({viewport:{width:1000,height:760},reducedMotion:'reduce'}),errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.log('error',e.message)})
  const selector=mode.startsWith('grid') ? '.win-grid-item' : '.win-tree-item'
  const t=Date.now()
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/grid-tree-window-fixture.html?mode='+mode,{timeout:120000})
  await page.waitForFunction(sel=>document.querySelectorAll(sel).length>0,selector,{timeout:120000})
  await page.waitForTimeout(300)
  const elapsed=Date.now()-t
  const viewport=page.locator('.win-scroll-viewer-viewport').first()
  const measure=()=>viewport.evaluate((v,sel)=>({
    count:v.querySelectorAll(sel).length, extent:v.scrollHeight, size:v.clientHeight,
    first:[...v.querySelectorAll(sel)].slice(0,3).map(e=>({text:e.textContent.trim(),top:e.offsetTop,left:e.offsetLeft,width:e.offsetWidth,height:e.offsetHeight,presenterTop:e.firstElementChild?.getBoundingClientRect().top-e.getBoundingClientRect().top,presenterHeight:e.firstElementChild?.offsetHeight})),
    last:[...v.querySelectorAll(sel)].slice(-2).map(e=>e.textContent.trim())
  }),selector)
  const initial=await measure()
  const sample=await viewport.evaluate(async(v,sel)=>{
    const times=[];let prev=performance.now(),max=0
    for(let i=0;i<64;i++){await new Promise(r=>requestAnimationFrame(r));const now=performance.now();times.push(now-prev);prev=now;v.scrollTop=Math.min(v.scrollHeight-v.clientHeight,i*90);max=Math.max(max,v.querySelectorAll(sel).length)}
    await new Promise(r=>requestAnimationFrame(r));times.sort((a,b)=>a-b);return {p50:times[32],p95:times[60],maxFrame:times.at(-1),max,offset:v.scrollTop,missed:times.filter(t=>t>25).length}
  },selector)
  const after=await measure()
  console.log(mode,JSON.stringify({elapsed,initial,sample,after}))
  if(!process.env.GRID_TREE_BASELINE && !mode.endsWith('drag')){
    assert.ok(initial.extent>5000)
    assert.ok(initial.count<150 && sample.max<150,JSON.stringify({initial,sample}))
    const rows=page.locator(selector)
    await viewport.evaluate(v=>{v.scrollTop=0})
    await page.waitForTimeout(200)
    await rows.first().focus()
    await page.keyboard.press('End')
    await page.waitForTimeout(300)
    assert.ok((await page.evaluate(()=>document.activeElement.textContent)).includes('1499'))
    assert.ok(await viewport.evaluate(v=>v.scrollTop>v.scrollHeight-v.clientHeight-100))
    await page.keyboard.press('Home')
    await page.waitForTimeout(200)
    assert.ok(await viewport.evaluate(v=>v.scrollTop<100))
    if(mode==='tree'){
      await page.keyboard.press('ArrowLeft')
      await page.waitForTimeout(150)
      assert.equal(await rows.count(),1)
      await page.keyboard.press('ArrowRight')
      await page.waitForTimeout(200)
      assert.ok(await rows.count()>1 && await rows.count()<150)
    }
  }
  assert.deepEqual(errors,[])
  await page.close()
 }
}finally{await browser?.close();await server.close()}



