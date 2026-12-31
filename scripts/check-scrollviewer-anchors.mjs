import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1000,height:800}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/scrollviewer-anchors-fixture.html');await p.locator('#anchor-a').waitFor()
 const port=id=>p.locator(id+' .win-scroll-viewer-viewport');const offset=el=>el.evaluate(e=>e.scrollTop)
 await p.waitForFunction(()=>window.anchorFixture.candidateCount.value===2)
 await p.evaluate(()=>{window.anchorFixture.override.value=true;window.anchorFixture.viewer.value.ChangeView(null,125,null,true)})
 await p.waitForFunction(()=>window.anchorFixture.viewer.value.CurrentAnchor?.id==='anchor-b');await p.waitForTimeout(200)
 const oldTop=await p.locator('#anchor-b').evaluate(e=>e.getBoundingClientRect().top),initial=await offset(port('#viewer'))
 await p.evaluate(()=>window.anchorFixture.before.value+=70)
 await p.waitForFunction(n=>Math.abs(document.querySelector('#viewer .win-scroll-viewer-viewport').scrollTop-n-70)<2,initial)
 assert.ok(Math.abs(await p.locator('#anchor-b').evaluate(e=>e.getBoundingClientRect().top)-oldTop)<2)
 assert.equal(await p.evaluate(()=>window.anchorFixture.viewer.value.VerticalAnchorRatio),.5)
 await p.evaluate(()=>{const f=window.anchorFixture;f.override.value=false;f.viewer.value.UnregisterAnchorCandidate(f.b.value);f.viewer.value.VerticalAnchorRatio=0;f.viewer.value.ChangeView(null,180,null,true)})
 await p.waitForFunction(()=>window.anchorFixture.viewer.value.CurrentAnchor?.id==='anchor-a');assert.equal(await p.evaluate(()=>window.anchorFixture.candidateCount.value),1)
 await port('#bottom').evaluate(e=>e.scrollTop=e.scrollHeight);await p.waitForTimeout(200);await p.evaluate(()=>window.anchorFixture.endHeight.value+=90)
 await p.waitForFunction(()=>{const e=document.querySelector('#bottom .win-scroll-viewer-viewport');return Math.abs(e.scrollTop-(e.scrollHeight-e.clientHeight))<2})
 await p.evaluate(()=>window.anchorFixture.far.value.Focus());await p.waitForTimeout(250);assert.equal(await p.evaluate(()=>document.activeElement.id),'focus-far');assert.equal(await offset(port('#focus-viewer')),0)
 await p.evaluate(()=>{const f=window.anchorFixture;f.focusViewer.value.BringIntoViewOnFocusChange=true;f.near.value.Focus();f.far.value.Focus()});await p.waitForTimeout(250);assert.ok(await offset(port('#focus-viewer'))>400)
 await p.locator('#focus-list [role=option]').last().evaluate(e=>e.focus());await p.waitForTimeout(250);assert.equal(await p.locator('#focus-list [role=option]').last().evaluate(e=>e===document.activeElement),true);assert.equal(await offset(port('#focus-list')),0)
 assert.deepEqual(errors,[]);console.log('ScrollViewer actual registered candidates, AnchorRequested override, anchored layout correction, ratio runtime and bottom edge, disabled/enabled focus scrolling PASS')
}finally{await b?.close();await s.close()}
