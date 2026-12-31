import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}})
await server.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:900,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/framework-style-fixture.html')
 await p.locator('#derived').waitFor({timeout:60000})
 const measure=id=>p.locator('#'+id).evaluate(e=>({width:e.offsetWidth,height:e.offsetHeight,text:e.innerText,accent:e.classList.contains('AccentButtonStyle')}))
 assert.deepEqual(await measure('derived'),{width:175,height:48,text:'Derived content',accent:true})
 assert.deepEqual(await measure('object'),{width:150,height:42,text:'Object content',accent:false});assert.equal((await measure('plain')).accent,true)
 await p.locator('#change').click();await p.waitForFunction(()=>document.querySelector('#object').offsetWidth===200);assert.equal((await measure('object')).text,'Updated content')
 assert.deepEqual(errors,[]);console.log('XAML keyed Style, BasedOn, built-in style, explicit property precedence and dynamic object setters passed')
}finally{await b?.close();await server.close()}
