import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1100,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/content-theme-fixture.html')
 await p.locator('#presenter').waitFor();await p.waitForTimeout(370)
 const animation=selector=>p.locator(selector).evaluate(el=>el.getAnimations({subtree:true}).filter(a=>a.effect?.getKeyframes().some(k=>typeof k.transform==='string'&&k.transform.includes('translate'))).map(a=>({target:a.effect.target.className,frames:a.effect.getKeyframes()})))
 await p.locator('#update').click()
 const present=await animation('#presenter'),button=await animation('#button')
 console.log(JSON.stringify({present,button}))
 assert.ok(present.some(a=>a.frames[0].transform.includes('50px')&&a.frames[0].transform.includes('12px')))
 assert.ok(button.some(a=>a.frames[0].transform.includes('-30px')))
 assert.ok((await animation('#checkbox')).some(a=>a.frames[0].transform.includes('20px')))
 assert.ok((await animation('#radio')).some(a=>a.frames[0].transform.includes('-20px')))
 await p.waitForTimeout(400)
 await p.locator('#button').hover();assert.equal((await animation('#button')).length,0)
 await p.locator('#button').click();assert.equal(await p.locator('#count').innerText(),'1')
 await p.emulateMedia({reducedMotion:'reduce'});await p.locator('#update').click()
 assert.equal((await animation('#presenter')).length,0);assert.equal((await animation('#button')).length,0)
 assert.equal((await animation('#checkbox')).length,0);assert.equal((await animation('#radio')).length,0)
 assert.deepEqual(errors,[]);console.log('ContentPresenter and Button XAML content transition offsets, hover isolation, click, and reduced motion PASS')
}finally{await b?.close();await s.close()}
