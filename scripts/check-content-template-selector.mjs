import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1000,height:1100}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/content-selector-fixture.html')
 const ids=['presenter','button','toggle','repeat','link','dropdown','split','togglesplit','xaml','function','property','property2','swipe','pivotitem','tabs']
 for(const id of ids){let node=p.locator('#'+id+' .normal-template');await node.waitFor({timeout:6000});assert.equal(await node.innerText(),'Item A');console.log(id,'initial')}
 assert.equal(await p.locator('#precedence .explicit-template').innerText(),'Item A')
 await p.locator('#change').click()
 for(const id of ids){let node=p.locator('#'+id+' .warning-template');await node.waitFor({timeout:6000});assert.equal(await node.innerText(),'Item B');console.log(id,'updated')}
 assert.equal(await p.locator('#precedence .explicit-template').innerText(),'Item B');await p.locator('#tabs').getByRole('tab').filter({hasText:'Two'}).click();await p.locator('#tabs .win-tab-view-content-panel:not([hidden]) .warning-template').waitFor();assert.equal(await p.locator('#tabs .win-tab-view-content-panel:not([hidden]) .warning-template').innerText(),'Item B')
 await p.locator('#button').click();assert.equal(await p.locator('#clicks').innerText(),'1')
 await p.locator('#toggle').click();assert.equal(await p.locator('#toggle').getAttribute('aria-pressed'),'true')
 await p.locator('#show-dialog').click();const dialog=p.getByRole('dialog');await dialog.locator('.warning-template').waitFor();assert.equal(await dialog.locator('.warning-template').innerText(),'Item B');await dialog.getByRole('button',{name:'Close',exact:true}).click();await p.locator('#tip-anchor').click();const tip=p.getByRole('tooltip');await tip.locator('.warning-template').waitFor();assert.equal(await tip.locator('.warning-template').innerText(),'Item B');assert.deepEqual(errors,[]);console.log('ContentTemplateSelector real templates, reactive content and precedence, XAML binding/object element, button input PASS')
}finally{await b?.close();await s.close()}
