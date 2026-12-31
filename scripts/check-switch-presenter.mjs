import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}}); await s.listen();let b
try{b=await chromium.launch({channel:'msedge'});const p=await b.newPage({reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/switch-presenter-fixture.html');await p.waitForFunction(()=>window.switchFixture?.presenter.value?.CurrentCase?.IsDefault===true,null,{timeout:20000})
const demo=p.locator('#switch-demo'),external=p.locator('#external-demo')
const waitText=async(locator,expected)=>{await locator.getByText(expected,{exact:true}).waitFor();const id=await locator.getAttribute('id');await p.waitForFunction(([id,expected])=>document.getElementById(id)?.innerText===expected,[id,expected],{timeout:3000});assert.equal(await locator.innerText(),expected);assert.equal(await locator.locator('.win-case-content:not([aria-hidden=true])').count(),1)}
await waitText(demo,'Default fallback')
await p.evaluate(()=>window.switchFixture.bound.value='A');await waitText(demo,'First A')
await p.evaluate(()=>window.switchFixture.first.value.Value='B');await waitText(demo,'Second A')
await p.evaluate(()=>{const f=window.switchFixture;f.presenter.value.Value='B';f.first.value.Content='Programmatic first content'})
await waitText(demo,'Programmatic first content')
await p.evaluate(()=>{const f=window.switchFixture;f.presenter.value.SwitchCases.Add(new f.SwitchCase('X','Added programmatic'));f.presenter.value.Value='X'})
await waitText(demo,'Added programmatic');assert.equal(await p.evaluate(()=>window.switchFixture.presenter.value.SwitchCases.Count),4)
await p.evaluate(()=>{const f=window.switchFixture;f.presenter.value.SwitchCases.RemoveAt(3)})
await waitText(demo,'Default fallback')
await p.evaluate(()=>{const f=window.switchFixture;f.presenter.value.SwitchCases=new f.CaseCollection(new f.SwitchCase('2','Numeric match'),new f.SwitchCase(null,'Numeric default',true));f.presenter.value.TargetType='x:Int32';f.presenter.value.Value=2})
await waitText(demo,'Numeric match')
await p.evaluate(()=>window.switchFixture.presenter.value.Value=3);await waitText(demo,'Numeric default')
await p.evaluate(()=>{const f=window.switchFixture;f.presenter.value.SwitchCases=new f.CaseCollection(new f.SwitchCase({id:1},'Object correct only by identity'),new f.SwitchCase(null,'Object fallback',true));f.presenter.value.TargetType=null;f.presenter.value.Value={id:1}})
await waitText(demo,'Object fallback')
await p.evaluate(()=>{const f=window.switchFixture;f.presenter.value.SwitchCases=new f.CaseCollection(new f.SwitchCase('Dog','Mapped enum'),new f.SwitchCase(null,'Enum fallback',true));f.presenter.value.TargetType={Dog:2,Cat:1};f.presenter.value.Value=2})
await waitText(demo,'Mapped enum')
await waitText(external,'External Alpha');await p.evaluate(()=>window.switchFixture.externalPresenter.value.Value='not found');await waitText(external,'External fallback');assert.equal(await p.evaluate(()=>window.switchFixture.externalValue.value),'not found')
await p.evaluate(()=>window.switchFixture.external.value.Append(new window.switchFixture.SwitchCase('not found','Live collection mutation')));await waitText(external,'Live collection mutation')
assert.deepEqual(errors,[]);console.log('SwitchPresenter one active/default case, XAML property elements and writable Case/Value/TargetType/SwitchCases, live collection, current case, actual typed comparisons, two-way binding PASS')
}finally{await b?.close();await s.close()}