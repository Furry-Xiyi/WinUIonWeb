import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await server.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:700,height:600}})
 const got=[];p.on('response',r=>{if(r.url().endsWith('.xaml'))got.push(r.status())})
 await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/default-style-uri-fixture.html')
 const el=p.locator('#uri');await el.waitFor()
 await p.waitForFunction(()=>document.querySelector('#uri')?.textContent.includes('URI default'),null,{timeout:10000})
 const a=await el.boundingBox(),b2=await p.locator('#override').boundingBox();console.log(a,b2,got)
 assert.equal(a.width,180);assert.equal(a.height,56);assert.equal(b2.width,125);assert.equal(b2.height,56);assert.equal(await p.locator('#override').innerText(),'Local');assert.deepEqual(got,[200])
 await p.locator('#clear').click();await p.waitForFunction(()=>!document.querySelector('#uri')?.textContent.includes('URI default'))
 console.log('Actual same-origin XAML style URI, BasedOn, primitive resource, explicit override, dynamic cleanup PASS')
}finally{await b?.close();await server.close()}
