import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await server.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:700,height:600}})
 await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/theme-transition-fixture.html')
 await p.locator('#show').click()
 const el=p.locator('#moving');await el.waitFor()
 const read=()=>el.evaluate(e=>({x:e.getBoundingClientRect().x,offset:e.offsetLeft,opacity:Number(getComputedStyle(e).opacity),animations:e.getAnimations().filter(a=>a.playState==='running').length}))
 const entry=await read();console.log('entrance',entry);assert.ok(entry.animations>=1&&entry.x>entry.offset+1);assert.ok(entry.opacity<.6)
 await p.waitForTimeout(350);const steady=await read();assert.ok(Math.abs(steady.opacity-.6)<.01)
 await p.locator('#shift').click();await p.waitForTimeout(35);const intermediate=await read();console.log('reposition',steady,intermediate)
 assert.ok(intermediate.animations>0&&intermediate.x>steady.x&&intermediate.x<steady.x+100)
 await p.waitForTimeout(320);const end=await read();assert.ok(Math.abs(end.x-steady.x-100)<1)
 await p.emulateMedia({reducedMotion:'reduce'});await p.locator('#shift').click();await p.waitForTimeout(35);assert.equal((await read()).animations,0)
 console.log('Actual XAML TransitionCollection entrance, reposition, preserved opacity and reduced motion PASS')
}finally{await b?.close();await server.close()}
