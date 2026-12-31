import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1200,height:850}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/group-selector-fixture.html')
 for(const root of [p.locator('#list'),p.locator('#grid')]){
  await root.locator('.standard-group').waitFor();assert.equal(await root.locator('.standard-group').innerText(),'One');assert.equal(await root.locator('.special-group').innerText(),'Two');assert.equal(await root.getByText('Empty',{exact:true}).count(),0)
 }
 assert.equal(await p.locator('#level').innerText(),'0');assert.equal(await p.locator('#inline .special-group').innerText(),'Two');assert.equal(await p.locator('#fallback .fallback-group').count(),2);assert.equal(await p.locator('#fallback').getByText('Empty',{exact:true}).count(),0)
 await p.locator('#change').click()
 for(const root of [p.locator('#list'),p.locator('#grid')]){assert.equal(await root.locator('.special-group').count(),2);assert.equal(await root.locator('.standard-group').count(),0)}
 await p.locator('#replace').click()
 for(const root of [p.locator('#list'),p.locator('#grid')]){assert.equal(await root.locator('.standard-group').count(),3);assert.equal(await root.getByText('Empty',{exact:true}).count(),1)}
 assert.deepEqual(errors,[]);console.log('ListView/GridView group selector level, distinct header templates, changing group, HidesIfEmpty and runtime replacement PASS')
}finally{await b?.close();await s.close()}
