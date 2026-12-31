import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1200,height:850},hasTouch:true}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/zoom-chain-fixture.html');await p.locator('#inner').waitFor();const cdp=await p.context().newCDPSession(p)
 const values=()=>p.evaluate(()=>{const f=window.chainFixture;return {outer:f.outer.value.ZoomFactor,inner:f.inner.value.ZoomFactor,complete:f.parentComplete.value}})
 const reset=async(enabled,outer=1,inner=1)=>{await p.evaluate(({enabled,outer,inner})=>{const f=window.chainFixture;f.outer.value.ChangeView(0,0,outer,true);f.inner.value.ChangeView(0,0,inner,true);f.inner.value.IsZoomChainingEnabled=enabled;f.parentComplete.value=0},{enabled,outer,inner});await p.waitForTimeout(250)}
 const pinch=async(from,to)=>{const r=await p.locator('#inner > .win-scroll-viewer-viewport').boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2,pts=d=>[{x:x-d,y,id:1},{x:x+d,y,id:2}];await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:pts(from)});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:pts(to)});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(500)}
 const eq=(a,b)=>assert.ok(Math.abs(a-b)<.025,`Expected ${b}, got ${a}`)
 await reset(true);await pinch(40,100);const first=await values();console.log('upper chain',first);eq(first.inner,1.5);eq(first.outer,2.5/1.5);assert.equal(first.complete,1)
 await reset(false);await pinch(40,100);const disabled=await values();console.log('disabled',disabled);eq(disabled.inner,1.5);eq(disabled.outer,1);assert.equal(disabled.complete,0)
 await reset(true,1.5,1);await pinch(60,24);const lower=await values();console.log('lower chain',lower);eq(lower.inner,.75);eq(lower.outer,1.5*.4/.75)
 await reset(true,1,1.5);const r=await p.locator('#inner > .win-scroll-viewer-viewport').boundingBox();await cdp.send('Input.dispatchMouseEvent',{type:'mouseWheel',x:r.x+r.width/2,y:r.y+r.height/2,modifiers:2,deltaX:0,deltaY:-100});await p.waitForTimeout(500);const wheel=await values();eq(wheel.inner,1.5);eq(wheel.outer,1)
 assert.deepEqual(errors,[]);console.log('Actual nested touch pinch residuals chain at both limits, opt-out, completion, and nonchaining Ctrl+wheel PASS')
}finally{await b?.close();await s.close()}
