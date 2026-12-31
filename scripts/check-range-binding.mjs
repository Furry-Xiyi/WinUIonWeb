import assert from 'node:assert/strict'
import {createServer} from 'vite'
import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge',headless:true})
 const p=await b.newPage({viewport:{width:900,height:1100}}),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/range-binding-fixture.html',{waitUntil:'domcontentloaded',timeout:90000})
 await p.waitForFunction(()=>window.bindFixture.names.sliderOne&&window.bindFixture.names.numberOne&&window.bindFixture.names.numberText)
 const slide=id=>p.locator('#'+id+' [role=slider]')
 const num=id=>p.locator('#'+id+' input')
 const vals=async()=>({s:await slide('sliderOne').getAttribute('aria-valuenow'),n:await num('numberOne').inputValue(),t:await num('numberText').inputValue(),defaultS:await slide('sliderDefault').getAttribute('aria-valuenow'),defaultN:await num('numberDefault').inputValue(),liveS:await slide('sliderLive').getAttribute('aria-valuenow'),liveN:await num('numberLive').inputValue(),writeS:await slide('sliderWrite').getAttribute('aria-valuenow'),writeN:await num('numberWrite').inputValue()})
 assert.deepEqual(await vals(),{s:'20',n:'20',t:'12',defaultS:'20',defaultN:'20',liveS:'20',liveN:'20',writeS:'20',writeN:'20'})
 await p.evaluate(()=>{const f=window.bindFixture;Object.assign(f.model.value,{Value:40,Min:5,Max:50,Step:4,Header:'Changed',Enabled:false,Mode:'Hidden',Text:'34'});f.direct.value=40;f.live.value=40;f.write.value=40})
 await p.waitForTimeout(200)
 assert.deepEqual(await vals(),{s:'20',n:'20',t:'12',defaultS:'20',defaultN:'20',liveS:'40',liveN:'40',writeS:'40',writeN:'40'})
 assert.equal(await slide('sliderOne').getAttribute('aria-valuemax'),'100')
 assert.equal(await slide('sliderOne').getAttribute('aria-disabled'),'false')
 assert.ok((await p.locator('#numberOne').innerText()).includes('Initial'))
 await slide('sliderOne').focus();await p.keyboard.press('ArrowRight')
 await num('numberOne').focus();await p.keyboard.press('ArrowUp')
 await num('numberText').fill('23');await p.keyboard.press('Enter')
 assert.equal((await vals()).s,'21');assert.equal((await vals()).n,'21');assert.equal((await vals()).t,'23')
 assert.equal(await p.evaluate(()=>window.bindFixture.model.value.Value),40)
 assert.equal(await p.evaluate(()=>window.bindFixture.model.value.Text),'34')
 await slide('sliderWrite').focus();await p.keyboard.press('ArrowRight');await p.waitForTimeout(100)
 assert.equal(await p.evaluate(()=>window.bindFixture.write.value),41);assert.equal(await num('numberWrite').inputValue(),'41')
 await num('numberWrite').focus();await p.keyboard.press('ArrowUp');await p.waitForTimeout(100)
 assert.equal(await p.evaluate(()=>window.bindFixture.write.value),42);assert.equal(await slide('sliderWrite').getAttribute('aria-valuenow'),'42')
 await p.evaluate(()=>{window.bindFixture.names.sliderOne.Maximum=80;window.bindFixture.names.numberOne.SmallChange=10;window.bindFixture.model.value={Value:20,Min:0,Max:100,Step:1,Header:'Initial',Enabled:true,Mode:'Inline',Text:'12'}})
 await p.waitForTimeout(200)
 assert.equal((await vals()).s,'20');assert.equal((await vals()).n,'20');assert.equal((await vals()).t,'12')
 assert.equal(await slide('sliderOne').getAttribute('aria-valuemax'),'100')
 assert.equal(await p.evaluate(()=>window.bindFixture.names.numberOne.SmallChange),1)
 assert.deepEqual(errors,[])
 console.log('PASS Slider and NumberBox: default x:Bind snapshot, OneTime target edit isolation, same-value DataContext replacement, live and TwoWay synchronization, range property snapshots.')
}finally{await b?.close();await s.close()}
