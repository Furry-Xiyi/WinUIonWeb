import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await server.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:900,height:900},deviceScaleFactor:2})
 const err=[];p.on('pageerror',e=>err.push(e.message))
 await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/xamlroot-fixture.html')
 await p.waitForFunction(()=>window.inspectRoot!==undefined)
 const info=await p.evaluate(()=>window.inspectRoot());console.log(info)
 assert.deepEqual(info,{same:true,different:true,size:{Width:400,Height:320},dpr:2,visible:true,content:'root-one'})
 await p.locator('#root-one').evaluate(e=>e.style.width='450px')
 await p.waitForFunction(()=>window.rootChanges.at(-1)?.Width===450)
 const count=await p.evaluate(()=>window.rootChanges.length);await p.evaluate(()=>window.removeRootChanged())
 await p.locator('#root-one').evaluate(e=>e.style.width='460px');await p.waitForTimeout(100);assert.equal(await p.evaluate(()=>window.rootChanges.length),count)
 await p.evaluate(()=>{void window.openDialog()});await p.getByRole('dialog',{name:'Implicit'}).getByRole('button',{name:'Close',exact:true}).waitFor()
 const result=await p.evaluate(async()=>{try{await window.openExplicit();return 'not blocked'}catch(e){return String(e)}})
 assert.match(result,/Only one ContentDialog/);await p.getByRole('dialog',{name:'Implicit'}).getByRole('button',{name:'Close',exact:true}).click()
 await p.evaluate(()=>{void window.openExplicit()});const explicit=p.getByRole('dialog',{name:'Explicit'}).getByRole('button',{name:'Close',exact:true});await explicit.waitFor();await explicit.click()
 assert.deepEqual(err,[]);console.log('XamlRoot identity, measured dimensions and DPR, Changed add/remove, real dialog root collision PASS')
}finally{await b?.close();await server.close()}
