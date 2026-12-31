import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1000,height:800}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/combo-editor-style-fixture.html',{waitUntil:'domcontentloaded',timeout:90000})
 const combo=p.locator('#combo'),field=combo.locator('input')
 await combo.locator('.win-combo-edit-display').click()
 await field.waitFor()
 const read=()=>field.evaluate(e=>{const s=getComputedStyle(e);return{font:s.fontSize,color:s.color,align:s.textAlign,max:e.maxLength,left:s.paddingLeft,right:s.paddingRight,height:e.closest('.win-combo-editable').getBoundingClientRect().height}})
 console.log('initial',await read())
 assert.deepEqual(await read(),{font:'18px',color:'rgb(255, 0, 0)',align:'center',max:4,left:'10px',right:'38px',height:42})
 await field.fill('123456');assert.equal(await field.inputValue(),'1234');await field.press('Enter');console.log('submitted1',await p.locator('#submitted').innerText(),await combo.innerText());assert.equal(await combo.locator('.win-combo-content').innerText(),'1234');assert.equal(await p.locator('#submitted').innerText(),'1234')
 await p.locator('#replace').click()
 await combo.locator('.win-combo-edit-display').click();await field.waitFor()
 console.log('runtime',await read());const r=await read();assert.equal(r.font,'22px');assert.equal(r.color,'rgb(0, 128, 0)');assert.equal(r.max,6);assert.equal(r.height,44)
 await field.fill('Zebra');await field.press('Enter');assert.equal(await p.locator('#submitted').innerText(),'Zebra')
 assert.notEqual(await p.locator('#regular .win-combo-content').evaluate(e=>getComputedStyle(e).fontSize),'30px')
 assert.deepEqual(errors,[]);console.log('ComboBox actual editable TextBoxStyle XAML/runtime, maxlength, typography, padding, height, text submission and noneditable unaffected PASS')
}finally{await b?.close();await s.close()}
