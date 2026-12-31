import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1000,height:800}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/cbf-backdrop-fixture.html')
 const host=p.locator('.win-commandbar-flyout'),backdrop=host.locator('.win-cbf-custom-backdrop'),allowed=p.locator('#allow'),other=p.locator('#other')
 const open=async()=>{await p.locator('#open').click();await host.waitFor();await p.waitForFunction(()=>getComputedStyle(document.querySelector('.win-cbf-dismiss-layer')).clipPath!=='none');await p.waitForTimeout(300)}
 const isHit=el=>el.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))});const clickCenter=async el=>{const r=await el.boundingBox();await p.mouse.click(r.x+r.width/2,r.y+r.height/2)}
 await open();assert.equal(await backdrop.count(),2);assert.equal(await host.locator('[data-menu-material]').count(),0);assert.equal(await p.evaluate(()=>document.activeElement.id),'open');assert.equal(await p.locator('.win-cbf-dismiss-shade').count(),1)
 const geometries=await backdrop.evaluateAll(list=>list.map(e=>{const a=e.parentElement.getBoundingClientRect(),b=e.getBoundingClientRect();return [Math.abs(a.width-b.width),Math.abs(a.height-b.height),getComputedStyle(e).pointerEvents,e.dataset.systemBackdropState]}));console.log(geometries);assert.ok(geometries.every(g=>g[0]<=2&&g[1]<=2&&g[2]==='none'&&g[3]==='Fallback'))
 assert.equal(await isHit(allowed),true);assert.equal(await isHit(other),false);await clickCenter(other);await host.waitFor({state:'hidden'});assert.equal(await p.locator('#ordinary').innerText(),'0')
 await open();await clickCenter(allowed);await host.waitFor({state:'hidden'});assert.equal(await p.locator('#count').innerText(),'1')
 await p.locator('#switch').click();await open();await p.waitForFunction(()=>[...document.querySelectorAll('.win-cbf-custom-backdrop')].every(e=>getComputedStyle(e).backgroundColor==='rgb(32, 32, 32)'))
 await host.getByRole('button',{name:'Primary'}).click();await host.waitFor({state:'hidden'});assert.equal(await p.locator('#invoked').innerText(),'1')
 await p.locator('#clear').click();await open();assert.equal(await backdrop.count(),0);assert.equal(await host.locator('[data-menu-material]').count(),4);await p.keyboard.press('Escape');await host.waitFor({state:'hidden'})
 assert.deepEqual(errors,[]);console.log('CommandBarFlyout real primary/overflow backdrop surfaces, runtime replacement and default restoration; designated input pass-through, overlay, focus policy and command invocation PASS')
}finally{await b?.close();await s.close()}
