import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:900,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/toggle-buttonbase-fixture.html')
 await p.locator('#checktemplate .normal-templated').waitFor();assert.equal(await p.locator('#radiotemplate .normal-templated').innerText(),'Alpha')
 await p.locator('#change').click();for(const id of ['checktemplate','radiotemplate']){await p.locator('#'+id+' .important-templated').waitFor();assert.equal(await p.locator('#'+id+' .important-templated').innerText(),'Beta')}
 const result=()=>p.locator('#result').innerText()
 const checked=id=>p.locator('#'+id).getAttribute('aria-checked')
 const radio=id=>p.locator('#'+id+' input').isChecked()
 const move=async id=>{const r=await p.locator('#'+id).boundingBox();await p.mouse.move(r.x+10,r.y+r.height/2)}
 await move('checkrelease');await p.mouse.down();assert.equal(await result(),'0||0');await p.mouse.up();assert.equal(await checked('checkrelease'),'true');assert.equal(await result(),'1|checkrelease|1')
 await move('checkpress');await p.mouse.down();assert.equal(await checked('checkpress'),'true');assert.equal(await result(),'2|checkpress|2');await p.mouse.up();assert.equal(await result(),'2|checkpress|2')
 await move('checkhover');assert.equal(await checked('checkhover'),'true');assert.equal(await result(),'3|checkhover|3');await p.mouse.down();await p.mouse.up();assert.equal(await result(),'3|checkhover|3')
 await p.locator('#checkrelease').focus();await p.keyboard.press('Space');assert.equal(await checked('checkrelease'),'false');assert.equal(await result(),'4|checkrelease|4')
 await move('radiorelease');await p.mouse.down();assert.equal(await result(),'4|checkrelease|4');await p.mouse.up();await p.waitForTimeout(70);assert.equal(await radio('radiorelease'),true);assert.equal(await result(),'5|radiorelease|5')
 await move('radiopress');await p.mouse.down();assert.equal(await radio('radiopress'),true);assert.equal(await result(),'6|radiopress|6');await p.mouse.up();await p.waitForTimeout(70);assert.equal(await radio('radiopress'),true);assert.equal(await radio('radiorelease'),false);assert.equal(await result(),'6|radiopress|6')
 await move('radiohover');await p.waitForTimeout(60);assert.equal(await radio('radiohover'),true);assert.equal(await result(),'7|radiohover|7');await p.mouse.down();await p.mouse.up();await p.waitForTimeout(60);assert.equal(await radio('radiohover'),true);assert.equal(await result(),'7|radiohover|7')
 await p.locator('#allow').click();assert.equal(await p.locator('#checkrelease').getAttribute('aria-disabled'),'true');assert.equal(await p.locator('#radiorelease input').isDisabled(),true)
 await p.locator('#checkrelease').click({force:true});assert.equal(await result(),'7|radiohover|7')
 assert.deepEqual(errors,[]);console.log('Checkbox + RadioButton content selectors with nested data, ClickMode Release/Press/Hover (no double fire), native radio groups, Space and CanExecute PASS')
}finally{await b?.close();await s.close()}
