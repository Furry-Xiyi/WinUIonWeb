import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1100,height:850}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/pivot-parity-fixture.html')
 await p.locator('#selected .standard').waitFor()
 const visible=sel=>p.locator(sel).filter({visible:true})
 assert.equal(await visible('#selected .standard').innerText(),'First')
 assert.equal(await p.locator('#display [role=tab]').first().innerText(),'Alpha')
 assert.equal(await visible('#display .win-pivot-item-content-presenter').innerText(),'Alpha')
 await p.locator('#selected').getByRole('tab',{name:'Beta'}).click()
 await visible('#selected .special').waitFor()
 assert.equal(await visible('#selected .special').innerText(),'Second')
 await p.locator('#selected').getByRole('tab',{name:'Alpha'}).click()
 await visible('#selected .standard').waitFor()
 await p.locator('#change').click()
 await visible('#selected .special').waitFor()
 assert.equal(await visible('#selected .special').innerText(),'Changed')
 assert.equal(await p.locator('#display [role=tab]').first().innerText(),'A')
 assert.equal(await visible('#display .win-pivot-item-content-presenter').innerText(),'A')
 const motion=await p.locator('#inline-pivot').evaluate(e=>e.getAnimations({subtree:true}).some(a=>a.effect.getKeyframes().some(k=>String(k.transform).includes('50px'))))
 assert.ok(motion,'ContentThemeTransition must actually animate')
 assert.equal(await visible('#inline-pivot .win-pivot-item-content-presenter').innerText(),'Updated')
 await p.locator('#replace').click()
 assert.equal(await visible('#inline-pivot .win-pivot-item-content-presenter').innerText(),'Replaced');await visible('#selected .standard').waitFor();assert.equal(await visible('#selected .standard').innerText(),'Changed')
 assert.deepEqual(errors,[]);console.log('Pivot ItemTemplateSelector, DisplayMemberPath, writable properties and native content transition PASS')
}finally{await b?.close();await s.close()}
