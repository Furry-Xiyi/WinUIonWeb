import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1000,height:800}}),errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.message)});p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/item-transitions-fixture.html');await p.waitForFunction(()=>window.transitionFixture?.repeater.value?.ItemTransitionProvider&&window.transitionFixture?.view.value?.ItemTransitionProvider);await p.waitForTimeout(350)
for(const target of ['r','v']){
 const root=p.locator(target==='r'?'.transition-repeater':'.transition-view')
 const animationCount=()=>root.evaluate(el=>el.getAnimations({subtree:true}).length)
 for(const [op,operation] of [['add',0],['remove',1],['move',2]]){
  await p.evaluate(([t,o])=>{window.transitionFixture.records[t].length=0;window.transitionFixture.modify(t,o)},[target,op])
  await p.waitForFunction(()=>document.querySelector('.win-item-removal-snapshot')||document.getAnimations().some(a=>a.effect?.target?.closest?.('.transition-repeater,.transition-view')),null,{timeout:4000})
  if(op==='remove')assert.equal(await p.locator('.win-item-removal-snapshot[aria-hidden=true]').count(),1)
  await p.waitForFunction(([t,operation])=>window.transitionFixture.records[t].some(x=>x.operation===operation),[target,operation],{timeout:4000})
  const events=await p.evaluate(t=>window.transitionFixture.records[t],target);assert.ok(events.every(x=>x.started));assert.ok(events.some(x=>x.operation===operation));await p.waitForTimeout(280)
  assert.equal(await p.locator('.win-item-removal-snapshot').count(),0);assert.equal(await animationCount(),0);console.log(target,op,events)
 }
}
await p.evaluate(()=>{const f=window.transitionFixture;f.records.v.length=0;f.layout.value='Horizontal'});await p.waitForFunction(()=>window.transitionFixture.records.v.some(x=>x.operation===2&&(x.triggers&8)),null,{timeout:4000});await p.waitForTimeout(260)
await p.evaluate(()=>{const f=window.transitionFixture;f.view.value.ItemTransitionProvider=f.custom;f.records.custom.length=0;f.modify('v','add')});await p.waitForFunction(()=>window.transitionFixture.records.custom.length>0,null,{timeout:4000});assert.ok(await p.evaluate(()=>window.transitionFixture.records.custom.every(x=>x.operation===0)))
await p.evaluate(()=>{const f=window.transitionFixture;f.view.value.ItemTransitionProvider=null;f.records.custom.length=0;f.modify('v','remove')});await p.waitForTimeout(300);assert.equal(await p.locator('.win-item-removal-snapshot').count(),0);assert.equal(await p.evaluate(()=>window.transitionFixture.records.custom.length),0)
await p.evaluate(()=>{const f=window.transitionFixture;f.resourceItems.value=['Z',...f.resourceItems.value]});await p.waitForFunction(()=>window.transitionFixture.resourceEvents.includes(0),null,{timeout:4000});
await p.evaluate(()=>{const f=window.transitionFixture;f.r.value=Array.from({length:80},(_,i)=>'Row '+i)});await p.waitForTimeout(550);await p.evaluate(()=>window.transitionFixture.records.r.length=0);const scroller=p.locator('.transition-repeater').locator("xpath=ancestor::*[contains(@class,'win-scroll-viewer-viewport')][1]");await scroller.evaluate(el=>{el.scrollTop=1450});await p.waitForTimeout(400);assert.equal(await p.evaluate(()=>window.transitionFixture.records.r.length),0);assert.equal(await p.locator('.win-item-removal-snapshot').count(),0);
await p.emulateMedia({reducedMotion:'reduce'});await p.evaluate(()=>{const f=window.transitionFixture;f.records.r.length=0;f.modify('r','add')});await p.waitForTimeout(300);assert.equal(await p.evaluate(()=>window.transitionFixture.records.r.length),0)
assert.deepEqual(errors,[]);console.log('Resource provider and virtualization scroll do not animate realization; Actual add/remove/move with bounds, XAML and programmatic provider, layout, custom provider, null opt-out, reduced motion PASS')
}finally{await b?.close();await s.close()}