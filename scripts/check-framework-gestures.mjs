import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}})
await server.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:900,height:900},hasTouch:true});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/framework-gesture-fixture.html');await p.locator('#child').waitFor({timeout:60000})
 const result=()=>p.locator('#result').innerText()
 await p.locator('#child').click();assert.equal(await result(),'child:tap|parent:tap')
 await p.locator('#child').dblclick();assert.equal(await result(),'child:tap|parent:tap|child:tap|parent:tap|child:double|parent:double')
 await p.locator('#child').click({button:'right'});assert.match(await result(),/child:right\|parent:right$/)
 const before=await result()
 await p.locator('#blocked').click();await p.locator('#blocked').dblclick();await p.locator('#blocked').click({button:'right'});assert.equal(await result(),before)
 await p.locator('#handled').click();assert.equal(await result(),before+'|handled:tap')
 const c=await p.context().newCDPSession(p),r=await p.locator('#child').boundingBox(),pt={x:r.x+20,y:r.y+20,id:1}
 await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pt]});await p.waitForTimeout(650);await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(100)
 assert.match(await result(),/child:hold:Started\|parent:hold:Started/);assert.match(await result(),/child:hold:Completed\|parent:hold:Completed/)
 const after=await result(),r2=await p.locator('#blocked').boundingBox();await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r2.x+20,y:r2.y+20,id:1}]});await p.waitForTimeout(650);await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(100);assert.equal(await result(),after)
 assert.deepEqual(errors,[]);console.log('Tap/double/right/holding, bubbling, handled and all four origin gates passed with real mouse and browser touch events')
}finally{await b?.close();await server.close()}
