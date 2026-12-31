import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1000,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/calendar-appearance-fixture.html')
 const day=p.locator('#calendar .calendar-day-item:not(.is-today):not(.is-selected):not(.out-of-scope)').first()
 await day.waitFor();const label=p.locator('#calendar .month-label').first();await label.waitFor()
 const style=(node,props)=>node.evaluate((el,props)=>Object.fromEntries(props.map(key=>[key,getComputedStyle(el)[key]])),props)
 assert.deepEqual(await style(day,['fontStyle','justifyContent','alignContent']),{fontStyle:'italic',justifyContent:'start',alignContent:'start'})
 assert.deepEqual(await style(label,['fontStyle','textAlign','bottom']),{fontStyle:'oblique',textAlign:'right',bottom:'0px'})
 await day.focus();assert.equal((await style(day,['outlineColor'])).outlineColor,'rgb(0, 136, 0)')
 await p.locator('#align').click();await p.waitForFunction(()=>getComputedStyle(document.querySelector('#calendar .calendar-day-item')).justifyContent==='end')
 await p.locator('#style').click();await p.waitForFunction(()=>getComputedStyle(document.querySelector('#calendar .calendar-day-item')).fontSize==='19px')
 const after=await style(day,['fontStyle','fontSize','backgroundColor','color','justifyContent','alignContent','borderRadius'])
 assert.deepEqual(after,{fontStyle:'oblique',fontSize:'19px',backgroundColor:'rgb(255, 238, 221)',color:'rgb(18, 52, 86)',justifyContent:'end',alignContent:'end',borderRadius:'3px'})
 assert.equal(await day.evaluate(el=>getComputedStyle(el,'::before').borderTopWidth),'3px')
 assert.equal(await day.evaluate(el=>getComputedStyle(el,'::before').borderTopColor),'rgb(255, 0, 255)')
 const markup=p.locator('#markup .calendar-day-item').first();await markup.waitFor();assert.deepEqual(await style(markup,['fontSize','fontWeight']),{fontSize:'17px',fontWeight:'700'})
 await p.locator('#year').click();const month=p.locator('#calendar [data-panel="Year"] .calendar-large-item').first();await month.waitFor();assert.equal((await style(month,['fontStyle'])).fontStyle,'italic')
 const yearLabel=p.locator('#calendar [data-panel="Year"] .year-label').first();await yearLabel.waitFor();assert.equal((await style(yearLabel,['fontStyle'])).fontStyle,'italic')
 assert.deepEqual(errors,[]);console.log('10 calendar appearance properties, actual day style XAML element and object, focus, alignments/font changes PASS')
}finally{await b?.close();await s.close()}
