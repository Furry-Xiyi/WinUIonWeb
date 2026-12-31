import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1100,height:1100}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/appbar-buttonbase-fixture.html')
 const status=()=>p.locator('#status').innerText()
 await p.locator('#release').click();assert.equal(await status(),'1|Release|false')
 await p.locator('#press').hover();await p.mouse.down();assert.equal(await status(),'2|Press|false');await p.mouse.up();assert.equal(await status(),'2|Press|false')
 await p.locator('#hover').hover();assert.equal(await status(),'3|Hover|false');await p.mouse.down();await p.mouse.up();assert.equal(await status(),'3|Hover|false')
 await p.locator('#toggle').hover();await p.mouse.down();assert.equal(await status(),'4|Toggle|true');await p.mouse.up();assert.equal(await status(),'4|Toggle|true')
 await p.locator('#press').focus();await p.keyboard.press('Space');assert.equal(await status(),'5|Press|true')
 assert.match(await p.locator('#template').innerText(),/Alpha/);assert.match(await p.locator('#toggle-template').innerText(),/Alpha/)
 await p.locator('#change').click();await p.locator('#template .important-content').waitFor();assert.match(await p.locator('#toggle-template').innerText(),/Beta/)
 const frames=await p.locator('#template').evaluate(el=>el.getAnimations({subtree:true}).flatMap(a=>a.effect?.getKeyframes().map(k=>k.transform).filter(Boolean)??[]));console.log(frames);assert.ok(frames.some(f=>f.includes('20px')))
 assert.deepEqual(errors,[]);console.log('AppBarButton/AppBarToggleButton native input, click modes, command, toggle, templates and content transition PASS')
}finally{await b?.close();await s.close()}
