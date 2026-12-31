import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1100,height:850}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/frame-content-fixture.html')
 const t=async sel=>p.locator(sel).innerText()
 await p.locator('#templated').waitFor();assert.equal(await t('#templated'),'Alpha');assert.equal(await t('#selector .normal'),'Alpha')
 assert.equal(await t('#inline'),'Inline frame');assert.equal(await t('.direct-page'),'Direct page');assert.equal(await t('.declared-page'),'Declared page');assert.equal(await t('.regular-page'),'Regular page')
 await p.locator('#change').click();assert.equal(await t('#templated'),'Beta');assert.equal(await t('#selector .important'),'Beta')
 await p.locator('#write').click();assert.equal(await t('#templated'),'Gamma');assert.equal(await t('.direct-page'),'New page');assert.equal(await t('#inline'),'Replaced inline')
 await p.locator('#nav').click();await p.getByText('Navigated page',{exact:true}).waitFor();assert.equal(await t('#templated'),'Navigated page')
 const bp=p.locator('.bar-page'),top=bp.locator('.win-page-top-app-bar'),bottom=bp.locator('.win-page-bottom-app-bar'),main=bp.locator('.win-page-content')
 const rects=await bp.evaluate(e=>Object.fromEntries(['win-page-top-app-bar','win-page-content','win-page-bottom-app-bar'].map(name=>{const r=e.querySelector('.'+name).getBoundingClientRect();return [name,[r.top,r.bottom,r.width]]})))
 assert.equal(rects['win-page-top-app-bar'][1],rects['win-page-content'][0]);assert.equal(rects['win-page-content'][1],rects['win-page-bottom-app-bar'][0]);assert.equal(rects['win-page-top-app-bar'][2],400);assert.equal(rects['win-page-bottom-app-bar'][2],400)
 await top.getByRole('button',{name:'Top action'}).click();await bottom.getByRole('button',{name:'Bottom action'}).click();assert.equal(await t('#bar-count'),'2')
 const before=(await main.boundingBox()).height;await p.locator('#remove-bottom').click();assert.equal(await bottom.locator('.win-commandbar').count(),0);assert.ok((await main.boundingBox()).height>before)
 assert.deepEqual(errors,[]);console.log('Frame direct ContentTemplate, Selector, XAML property elements and runtime Content, real navigation overrides direct template; Page Content string/property/writable, actual dedicated CommandBar geometry/clicks/removal PASS')
}finally{await b?.close();await s.close()}
