import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1000,height:800}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/radio-indeterminate-fixture.html');await p.locator('#first').waitFor()
 const status=()=>p.evaluate(()=>{const f=window.radioFixture;return {first:f.first.value.IsChecked,second:f.second.value.IsChecked,three:f.first.value.IsThreeState,events:[...f.events.value]}})
 assert.deepEqual(await status(),{first:null,second:false,three:true,events:[]});assert.equal(await p.locator('#first input').isChecked(),false)
 await p.locator('#first').click();await p.locator('#first').click();assert.deepEqual(await status(),{first:true,second:false,three:true,events:['Checked']})
 await p.evaluate(()=>window.radioFixture.first.value.IsChecked=null);assert.equal(await p.locator('#first input').isChecked(),false);assert.deepEqual(await status(),{first:null,second:false,three:true,events:['Checked','Indeterminate']})
 await p.locator('#second').click();assert.deepEqual(await status(),{first:null,second:true,three:true,events:['Checked','Indeterminate']})
 await p.evaluate(()=>{window.radioFixture.first.value.IsThreeState=false;window.radioFixture.first.value.IsChecked=true});assert.deepEqual(await status(),{first:true,second:false,three:false,events:['Checked','Indeterminate','Checked']})
 await p.locator('#second').click();assert.deepEqual(await status(),{first:false,second:true,three:false,events:['Checked','Indeterminate','Checked','Unchecked']})
 assert.deepEqual(errors,[]);console.log('RadioButton nullable programmatic state, Indeterminate event, inherited writable IsThreeState, mutually exclusive non-toggle click, native radio unchecked display PASS')
}finally{await b?.close();await s.close()}
