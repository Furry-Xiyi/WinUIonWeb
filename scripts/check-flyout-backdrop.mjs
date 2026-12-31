import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1000,height:800}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/flyout-backdrop-fixture.html')
 await p.locator('#open').click()
 const presenter=p.locator('.flyout-presenter'),backdrop=presenter.locator('.win-flyout-backdrop')
 await backdrop.waitFor();await p.waitForFunction(()=>document.querySelector('.win-flyout-backdrop')?.dataset.systemBackdropState==='Fallback')
 await p.waitForTimeout(400)
 const geometry=await presenter.evaluate(e=>{const b=e.querySelector('.win-flyout-backdrop'),a=e.getBoundingClientRect(),r=b.getBoundingClientRect();return {widthDiff:a.width-r.width,heightDiff:a.height-r.height,pointer:getComputedStyle(b).pointerEvents,background:getComputedStyle(e).backgroundColor,curve:getComputedStyle(b).borderRadius,hostCurve:getComputedStyle(e).borderRadius}})
 console.log(geometry);assert.ok(Math.abs(geometry.widthDiff)<=2&&Math.abs(geometry.heightDiff)<=2);assert.equal(geometry.pointer,'none');assert.equal(geometry.background,'rgba(0, 0, 0, 0)');assert.equal(geometry.curve,geometry.hostCurve)
 assert.equal(await presenter.locator(':scope > .win-acrylic-visual').count(),0)
 await presenter.locator('#change').click();assert.equal(await presenter.locator('#count').innerText(),'1')
 await presenter.locator('#replace').click();await p.waitForFunction(()=>getComputedStyle(document.querySelector('.win-flyout-backdrop')).backgroundColor==='rgb(32, 32, 32)')
 await presenter.locator('#clear').click();assert.equal(await backdrop.count(),0);await presenter.locator(':scope > .win-acrylic-visual').waitFor({state:'attached'})
 await p.keyboard.press('Escape');await presenter.waitFor({state:'detached'});assert.deepEqual(errors,[]);console.log('Flyout backdrop declaration, geometry, runtime replacement/removal, interaction and close PASS')
}finally{await b?.close();await s.close()}
