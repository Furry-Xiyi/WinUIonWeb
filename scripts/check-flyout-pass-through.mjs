import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1000,height:800}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/flyout-pass-through-fixture.html')
 const presenter=p.locator('.flyout-presenter'),overlay=p.locator('.flyout-dismiss-layer'),allowed=p.locator('#allow'),other=p.locator('#other')
 const isHit=el=>el.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))})
 const clickCenter=async el=>{const r=await el.boundingBox();await p.mouse.click(r.x+r.width/2,r.y+r.height/2)}
 const open=async()=>{await p.locator('#open').click();await presenter.waitFor();await p.waitForFunction(()=>getComputedStyle(document.querySelector('.flyout-dismiss-layer')).clipPath!=='none');await p.waitForTimeout(300)}
 await open();assert.equal(await isHit(allowed),true);assert.equal(await isHit(other),false);assert.equal(await p.locator('.flyout-dismiss-shade').count(),1)
 await clickCenter(other);await presenter.waitFor({state:'detached'});assert.equal(await p.locator('#other-count').innerText(),'0')
 await open();await clickCenter(allowed);await presenter.waitFor({state:'detached'});assert.equal(await p.locator('#count').innerText(),'1')
 await open();await presenter.locator('#change').click();await p.waitForTimeout(100);assert.equal(await isHit(allowed),false);assert.equal(await isHit(other),true);await clickCenter(other);await presenter.waitFor({state:'detached'});assert.equal(await p.locator('#other-count').innerText(),'1')
 assert.deepEqual(errors,[]);console.log('Flyout actual designated element hit-test, click-through and dismissal; ordinary outside click absorbed, runtime reassignment and visual overlay PASS')
}finally{await b?.close();await s.close()}
