import assert from 'node:assert/strict'
import {createServer} from 'vite'
import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge',headless:true});const p=await b.newPage({viewport:{width:1000,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/toolkit-property-fixture.html');await p.waitForFunction(()=>Object.keys(window.toolkitProperty?.names??{}).length===4,{},{timeout:90000})
 const width=()=>p.locator('#stretch').evaluate(e=>e.getBoundingClientRect().width)
 assert.equal(await width(),250)
 await p.evaluate(()=>{const {card,nested,ex,wrap}=window.toolkitProperty.names;card.Header='Card assigned';card.Description='New description';card.Content='New content';card.IsClickEnabled=false;nested.Header='New nested';ex.Header='Expander assigned';ex.Description='New expander description';ex.Content='New expander content';ex.ItemsHeader='New items header';ex.ItemsFooter='New items footer';wrap.StretchChild='None'})
 await p.waitForTimeout(150); console.log('after setters',await p.evaluate(()=>({dom:['card','nested','ex','wrap'].map(id=>[id,document.getElementById(id).textContent]),values:[window.toolkitProperty.names.card.Header,window.toolkitProperty.names.ex.Header,window.toolkitProperty.names.wrap.StretchChild]})),errors)
 await p.waitForFunction(()=>document.querySelector('#card')?.textContent.includes('Card assigned')&&document.querySelector('#ex')?.textContent.includes('Expander assigned'))
 assert.match(await p.locator('#card').textContent(),/Card assigned.*New description.*New content/s);assert.equal(await p.locator('#card').getAttribute('role'),'group')
 assert.match(await p.locator('#nested').textContent(),/New nested/);assert.ok(!(await p.locator('#nested').textContent()).includes('Old nested'))
 assert.match(await p.locator('#ex').textContent(),/Expander assigned.*New expander description.*New expander content.*New items header.*Item.*New items footer/s)
 assert.ok(!(await p.locator('#ex').textContent()).includes('Old expander content'))
 assert.ok(await width()<50);assert.equal(await p.locator('#wrap').getAttribute('data-items-stretch'),'None')
 await p.evaluate(()=>{window.toolkitProperty.names.wrap.ItemsStretch='Last';window.toolkitProperty.header.value='Card new binding';window.toolkitProperty.expHeader.value='Expander new binding'})
 await p.waitForFunction(()=>document.querySelector('#card').textContent.includes('Card new binding')&&document.querySelector('#ex').textContent.includes('Expander new binding'))
 assert.equal(await width(),250)
 assert.deepEqual(errors,[]);console.log('SettingsCard/SettingsExpander named property setters, nested override, source updates, native StretchChild alias and legacy ItemsStretch actual layout PASS')
}finally{await b?.close();await s.close()}
