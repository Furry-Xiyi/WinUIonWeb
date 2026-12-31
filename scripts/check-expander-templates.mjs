import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1100,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/expander-templates-fixture.html')
 const section=id=>p.locator('#'+id+' .win-expander-content')
 await section('selector').waitFor();assert.equal(await section('selector').innerText(),'Alpha');assert.equal(await section('template').innerText(),'Alpha');assert.equal(await section('inline').innerText(),'Inline content');assert.equal(await section('plain').innerText(),'Plain content')
 await p.locator('#change').click();assert.equal(await section('selector').innerText(),'Beta');assert.equal(await section('template').innerText(),'Beta')
 const frames=await section('selector').evaluate(el=>el.getAnimations({subtree:true}).flatMap(a=>a.effect?.getKeyframes().map(k=>k.transform).filter(Boolean)??[]));console.log(frames);assert.ok(frames.some(f=>f.includes('25px')))
 await p.locator('#api').click();assert.equal(await section('selector').innerText(),'Gamma')
 await p.locator('#selector .win-expander-header').click();await p.waitForFunction(()=>document.querySelector('#selector .win-expander-grid').getAttribute('aria-hidden')==='true')
 await p.locator('#selector .win-expander-header').click();await p.waitForFunction(()=>document.querySelector('#selector .win-expander-grid').getAttribute('aria-hidden')==='false');assert.equal(await section('selector').innerText(),'Gamma')
 assert.deepEqual(errors,[]);console.log('Expander ContentTemplate/Selector/Transitions real data, writable Content, unchanged inline/plain and expand/collapse PASS')
}finally{await b?.close();await s.close()}
