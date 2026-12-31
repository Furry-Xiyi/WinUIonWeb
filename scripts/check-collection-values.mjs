import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1200,height:1500}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/collection-values-fixture.html')
 const selected=async id=>p.locator('#'+id+' [aria-selected=true]').allTextContents()
 for(const id of ['list','grid','box','literal']){await p.locator('#'+id+' [aria-selected=true]').waitFor();assert.match((await selected(id)).join(''),/Beta/)}
 assert.match(await p.locator('#control').innerText(),/Alpha[\s\S]*Beta[\s\S]*Gamma/)
 await p.locator('#set').click();for(const id of ['list','grid','box'])assert.match((await selected(id)).join(''),/Gamma/)
 await p.locator('#api').click();for(const id of ['list','grid','box'])assert.match((await selected(id)).join(''),/Alpha/)
 assert.equal(await p.locator('#result').innerText(),'a|a|a')
 for(const id of ['list','grid','box','literal'])await p.locator('#'+id).getByText('Gamma',{exact:true}).click()
 assert.equal(await p.locator('#result').innerText(),'c|c|c')
 for(const id of ['list','grid','box','literal'])assert.match((await selected(id)).join(''),/Gamma/)
 await p.locator('#path').click();for(const id of ['list','grid','box'])assert.match((await selected(id)).join(''),/C/)
 assert.match(await p.locator('#control').innerText(),/A[\s\S]*B[\s\S]*C/)
 await p.locator('#missing').click();for(const id of ['list','grid','box'])assert.equal((await selected(id)).length,0)
 await p.locator('#multi').getByText('Alpha',{exact:true}).click();assert.equal((await selected('multi')).length,2)
 await p.locator('#multi').getByText('Gamma',{exact:true}).click();assert.equal((await selected('multi')).length,3)
 await p.locator('#focus-list [aria-selected=true]').focus();await p.keyboard.press('ArrowDown');assert.match((await selected('focus-list')).join(''),/Beta/)
 await p.keyboard.press('Space');assert.match((await selected('focus-list')).join(''),/Gamma/)
 for(const kind of ['list','grid']){
   let id='follow-default-'+kind
   await p.locator('#'+id+' [aria-selected=true]').focus();await p.keyboard.press(kind==='grid'?'ArrowRight':'ArrowDown')
   assert.match((await selected(id)).join(''),/Beta/)
   id='follow-false-'+kind
   await p.locator('#'+id+' [aria-selected=true]').focus();const before=await p.locator('#focus-changes').innerText();await p.keyboard.press(kind==='grid'?'ArrowRight':'ArrowDown')
   assert.equal(await p.locator('#'+id+' :focus').innerText(),'Beta')
   assert.match((await selected(id)).join(''),/Alpha/);assert.equal(await p.locator('#focus-changes').innerText(),before)
   await p.keyboard.press('Space');assert.match((await selected(id)).join(''),/Beta/)
 }
 await p.locator('#enable-focus-follow').click()
 for(const kind of ['list','grid']){
   const id='follow-false-'+kind
   await p.locator('#'+id+' [aria-selected=true]').focus();await p.keyboard.press(kind==='grid'?'ArrowRight':'ArrowDown')
   assert.match((await selected(id)).join(''),/Gamma/)
 }
 console.log('SingleSelectionFollowsFocus defaults true; false preserves selection; Space commits; writable runtime enables follow.')
 assert.deepEqual(errors,[]);console.log('ListView, GridView, ListBox nested SelectedValuePath two-way and writable selection, literal selection, DisplayMemberPath, ItemsControl plain data, no-match PASS')
}finally{await b?.close();await s.close()}
