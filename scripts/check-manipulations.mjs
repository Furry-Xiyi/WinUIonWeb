import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}})
await server.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:900,height:900},hasTouch:true});const errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/manipulation-fixture.html',{waitUntil:'domcontentloaded',timeout:90000})
 const el=p.locator('#translate');await el.waitFor({timeout:60000});const r=await el.boundingBox()
 assert.equal(await el.evaluate(e=>e.style.touchAction),'none')
 await p.mouse.move(r.x+30,r.y+25);await p.mouse.down();await p.mouse.move(r.x+150,r.y+80,{steps:5});await p.mouse.up()
 const read=async()=>JSON.parse(await p.locator('#records').innerText())
 await p.waitForTimeout(1200)
 let arr=await read(); console.log('mouse',arr.length,arr.at(-1))
 assert.ok(arr.some(a=>a.name==='start'));assert.ok(arr.some(a=>a.name==='inertia'));assert.ok(arr.some(a=>a.name==='delta'&&a.inertial));assert.ok(arr.filter(a=>a.name==='delta').every(a=>a.delta.Translation.Y===0));assert.ok(arr.at(-1).cumulative.Translation.X>=120)
 const q=await p.locator('#pinch').boundingBox(), cdp=await p.context().newCDPSession(p)
 const xy=(x,y,id)=>({x:q.x+x,y:q.y+y,id})
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[xy(80,70,1),xy(130,70,2)]})
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[xy(55,40,1),xy(165,95,2)]})
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 arr=(await read()).slice(arr.length);console.log('pinch',arr)
 assert.ok(arr.some(a=>a.name==='delta'&&a.delta.Scale>1));assert.ok(arr.some(a=>a.name==='delta'&&Math.abs(a.delta.Rotation)>1));assert.ok(arr.some(a=>a.name==='end'))
 const sys=p.locator('#system'),s=await sys.boundingBox();assert.notEqual(await sys.evaluate(e=>e.style.touchAction),'none')
 await p.mouse.move(s.x+30,s.y+30);await p.mouse.down();await p.mouse.move(s.x+100,s.y+60);await p.mouse.up();assert.ok(!(await read()).some(a=>a.name==='system'))
 assert.deepEqual(errors,[]);console.log('Manipulation flags: actual mouse translate X/inertia, CDP 2-finger pinch+rotate, System default PASS')
}finally{await b?.close();await server.close()}
