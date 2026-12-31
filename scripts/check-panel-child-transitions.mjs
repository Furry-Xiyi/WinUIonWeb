import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'})
 for(const reducedMotion of ['no-preference','reduce']){
 const p=await b.newPage({viewport:{width:900,height:900},reducedMotion}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/panel-transitions-fixture.html')
 const old=p.locator('#old1');await old.waitFor();await p.waitForTimeout(380)
 const before=await old.evaluate(e=>e.offsetTop)
 await p.locator('#add').click();await p.locator('#new2').waitFor()
 if(reducedMotion==='no-preference'){
 await p.waitForFunction(()=>document.querySelector('#new2')?.getAnimations().length>=2)
 const detail=await p.evaluate(()=>Object.fromEntries(['new1','new2','old1','old2','new-child','g2'].map(id=>[id,document.getElementById(id)?.getAnimations().map(a=>({delay:a.effect.getTiming().delay,frames:a.effect.getKeyframes()}))])))
 console.log(JSON.stringify(detail));assert.ok(detail.new1.length>=2&&detail.new2.length>=2)
 assert.ok(detail.new2[0].delay>detail.new1[0].delay);assert.match(detail.new1[0].frames[0].transform,/34px.*9px/)
 assert.ok(detail.old1.some(a=>a.frames[0].transform?.includes('-96px')));assert.ok(detail.old2.some(a=>a.delay>0))
 assert.ok(detail['new-child'].some(a=>a.frames[0].transform?.includes('22px')));assert.ok(detail.g2.some(a=>a.frames[0].transform?.includes('21px')))
 }else{await p.waitForTimeout(100);assert.equal(await p.evaluate(()=>['new1','new2','old1','new-child','g2'].reduce((n,id)=>n+document.getElementById(id).getAnimations().length,0)),0)}
 await p.waitForTimeout(420);assert.equal(await old.evaluate(e=>e.offsetTop),before+96)
 await p.locator('#off').click();assert.equal(await p.locator('#list').evaluate(e=>e.querySelectorAll('[data-winui-fe-collapsed]').length),0)
 assert.deepEqual(errors,[]);console.log(reducedMotion,'panel entrance/reflow + border child + direct property + reduced motion PASS');await p.close()
 }
}finally{await b?.close();await s.close()}
