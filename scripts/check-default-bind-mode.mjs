import assert from 'node:assert/strict'
import {createServer} from 'vite'
import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge',headless:true})
 const p=await b.newPage({viewport:{width:900,height:1100}}),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/default-bind-mode-fixture.html',{waitUntil:'domcontentloaded',timeout:90000})
 const slide=id=>p.locator('#'+id+' [role=slider]'),input=id=>p.locator('#'+id+' input')
 await slide('wrapper').waitFor()
 const source=name=>p.evaluate(name=>window.modeFixture[name].value,name)
 const val=id=>slide(id).getAttribute('aria-valuenow')
 async function key(id){await slide(id).focus();await p.keyboard.press('ArrowRight');await p.waitForTimeout(60)}
 for(const [id,name,expected] of [['slider','SliderValue',21],['self','Self',41],['wrapper','Wrapper',51],['override','Override',30],['one','One',25],['nested','Nested',35],['direct','Direct',45]]){await key(id);assert.equal(await source(name),expected,id+' source')}
 await input('number').focus();await p.keyboard.press('ArrowUp');assert.equal(await source('NumberValue'),21)
 await p.locator('#checkbox').click();assert.equal(await source('Checked'),true)
 await input('textbox').fill('edited');assert.equal(await source('Text'),'initial');await slide('slider').focus();assert.equal(await source('Text'),'edited')
 await input('runtime').fill('local only');await slide('slider').focus();assert.equal(await source('Runtime'),'runtime')
 await p.evaluate(()=>{const f=window.modeFixture;for(const k of ['SliderValue','NumberValue','Override','One','Nested','Self','Direct','Wrapper'])f[k].value=70;f.Text.value='new text';f.Checked.value=false})
 await p.waitForTimeout(200)
 for(const id of ['slider','self','wrapper','override','nested'])assert.equal(await val(id),'70',id)
 assert.equal(await val('one'),'26');assert.equal(await val('direct'),'46');assert.equal(await input('number').inputValue(),'70');assert.equal(await input('textbox').inputValue(),'new text');assert.equal(await p.locator('#checkbox').getAttribute('aria-checked'),'false')
 assert.deepEqual(errors,[])
 console.log('PASS x:DefaultBindMode nested TwoWay/OneWay/OneTime, self and DOM scope, explicit override, default x:Bind, runtime Binding unaffected, TextBox LostFocus writeback')
}finally{await b?.close();await s.close()}
