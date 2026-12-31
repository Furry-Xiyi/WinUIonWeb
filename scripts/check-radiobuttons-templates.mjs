import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1100,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/radiobuttons-templates-fixture.html')
 const root=p.locator('#radios'),header=root.locator('.win-radio-buttons-header')
 await header.waitFor();assert.equal(await header.innerText(),'Header A');assert.equal(await root.locator('.win-radio-button').count(),2)
 await root.getByText('Beta',{exact:true}).click();assert.equal(await p.locator('#status').innerText(),'1|b')
 await root.locator('input:checked').focus();await p.keyboard.press('ArrowUp');assert.equal(await p.locator('#status').innerText(),'0|a')
 await p.locator('#header-change').click();assert.equal(await header.innerText(),'Header B')
 await p.locator('#template-change').click();assert.equal(await root.locator('.win-radio-content').first().innerText(),'a')
 assert.equal(await root.locator('input:checked').count(),1)
 assert.equal(await p.locator('#inline .win-radio-button').count(),2);await p.locator('#inline').getByText('Second',{exact:true}).click();assert.equal(await p.locator('#inline input:checked').count(),1)
 assert.deepEqual(errors,[]);console.log('RadioButtons HeaderTemplate/ItemTemplate, static resource data, public setter, native exclusive key navigation and inline items PASS')
}finally{await b?.close();await s.close()}
