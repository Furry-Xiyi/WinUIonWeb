import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1000,height:800},hasTouch:true}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/zoom-snap-fixture.html');await p.locator('#snap').waitFor()
 const value=(which='viewer')=>p.evaluate(which=>window.zoomFixture[which].value.ZoomFactor,which)
 const set=async(f,mode)=>{await p.evaluate(({f,mode})=>{const v=window.zoomFixture.viewer.value;v.ZoomSnapPointsType=mode;v.ChangeView(null,null,f,true)},{f,mode});await p.waitForTimeout(180)}
 const wheelCdp=await p.context().newCDPSession(p)
 const zoom=async(n,which='#snap')=>{const r=await p.locator(which+' .win-scroll-viewer-viewport').boundingBox();await Promise.all(Array.from({length:n},()=>wheelCdp.send('Input.dispatchMouseEvent',{type:'mouseWheel',x:r.x+r.width/2,y:r.y+r.height/2,deltaX:0,deltaY:-100,modifiers:2})));await p.waitForTimeout(550)}
 const near=(v,target)=>assert.ok(Math.abs(v-target)<.015,`Expected ${target}, got ${v}`)
 assert.deepEqual(await p.evaluate(()=>[...window.zoomFixture.viewer.value.ZoomSnapPoints]),[1,1.5,2,2.5])
 await set(1.37,'Mandatory');near(await value(),1.37)
 await set(1,'Mandatory');await zoom(4);near(await value(),1.5)
 await set(1,'Mandatory');await zoom(1);near(await value(),1.5)
 const pinch=async(from,to)=>{const r=await p.locator('#snap .win-scroll-viewer-viewport').boundingBox(),cx=r.x+r.width/2,cy=r.y+r.height/2,points=d=>[{x:cx-d,y:cy,id:1},{x:cx+d,y:cy,id:2}];await wheelCdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points(from)});await wheelCdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:points(to)});await wheelCdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(550)}
 await set(1,'MandatorySingle');await pinch(30,75);near(await value(),1.5)
 await set(1,'Optional');await zoom(1);near(await value(),1.1)
 await set(1.4,'Optional');await zoom(1);near(await value(),1.5)
 await set(1,'None');await zoom(2);near(await value(),1.21)
 await p.evaluate(()=>{const v=window.zoomFixture.viewer.value;v.ZoomSnapPoints.Clear();v.ZoomSnapPoints.Append(1.25);v.ZoomSnapPoints.Add(1.75)});await set(1,'Mandatory');await zoom(3);near(await value(),1.25)
 await zoom(1,'#plain');near(await value('plain'),1.1)
 // Real touchscreen pinch through the DevTools touch API; no simulated DOM dispatch.
 await p.evaluate(()=>{const v=window.zoomFixture.viewer.value;v.ZoomSnapPoints.Clear();v.ZoomSnapPoints.Append(1);v.ZoomSnapPoints.Append(1.5);v.ZoomSnapPoints.Append(2)});await set(1,'Mandatory')
 await pinch(40,55);near(await value(),1.5)
 assert.deepEqual(errors,[]);console.log('ZoomSnapPoints XAML numeric collection, writable methods, mandatory/optional/single/none, actual wheel and pinch, programmatic factor and no default points PASS')
}finally{await b?.close();await s.close()}
