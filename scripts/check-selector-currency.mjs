import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1000,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/selector-currency-fixture.html');await p.locator('#list').waitFor()
 const values=()=>p.evaluate(()=>{const f=window.currencyFixture;return {current:f.names.shared.View.CurrentItem,pos:f.names.shared.View.CurrentPosition,selection:['list','grid','box','combo','flip','off','plainBox'].map(k=>f[k].value.SelectedIndex)}})
 await p.waitForTimeout(300);console.log('initial',await values());assert.deepEqual(await values(),{current:'Alpha',pos:0,selection:[0,0,0,0,0,-1,0]})
 await p.locator('#list [role=option]').nth(1).click();await p.waitForTimeout(150);assert.deepEqual(await values(),{current:'Beta',pos:1,selection:[1,1,1,1,1,-1,0]})
 await p.evaluate(()=>window.currencyFixture.names.shared.View.MoveCurrentToLast());await p.waitForTimeout(150);assert.deepEqual(await values(),{current:'Gamma',pos:2,selection:[2,2,2,2,2,-1,0]})
 assert.equal(await p.locator('#current').innerText(),'Gamma')
 await p.evaluate(()=>window.currencyFixture.names.shared.View.MoveCurrentToPosition(-1));await p.waitForTimeout(150);assert.deepEqual(await values(),{current:null,pos:-1,selection:[-1,-1,-1,-1,-1,-1,0]})
 await p.evaluate(()=>window.currencyFixture.combo.value.SelectedIndex=0);await p.waitForTimeout(150);assert.deepEqual(await values(),{current:'Alpha',pos:0,selection:[0,0,0,0,0,-1,0]})
 await p.evaluate(()=>{const f=window.currencyFixture;f.off.value.IsSynchronizedWithCurrentItem=true;f.names.shared.View.MoveCurrentToPosition(1)});await p.waitForTimeout(150);assert.deepEqual(await values(),{current:'Beta',pos:1,selection:[1,1,1,1,1,1,0]})
 await p.evaluate(()=>{const {names}=window.currencyFixture;names.shared.View.addEventListener('CurrentChanging',(_,args)=>{if(args.IsCancelable)args.Cancel=true});names.shared.View.MoveCurrentToLast()});await p.waitForTimeout(150);assert.equal((await values()).current,'Beta')
 await p.evaluate(()=>window.currencyFixture.list.value.SelectedIndex=2);await p.waitForTimeout(150);assert.deepEqual(await values(),{current:'Beta',pos:1,selection:[1,1,1,1,1,1,0]})
 await p.evaluate(()=>window.currencyFixture.data.value.unshift('New'));await p.waitForTimeout(150);assert.deepEqual(await values(),{current:'Beta',pos:2,selection:[2,2,2,2,2,2,0]})
 assert.deepEqual(errors,[]);console.log('CollectionViewSource current item, real linked ListView/GridView/ListBox/ComboBox/FlipView, runtime opt-in/out, first current/default, cancellable currency and identity across insertion PASS')
}finally{await b?.close();await s.close()}
