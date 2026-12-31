import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}})
await server.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1100,height:1000},locale:'en-US'})
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 const url='http://127.0.0.1:'+server.httpServer.address().port+'/scripts/language-fixture.html'
 const back=id=>p.locator('#'+id+' .win-nav-back-button').getAttribute('aria-label')
 const checkMenu=async(id,label)=>{const f=p.locator('#'+id+' input');await f.click();await f.press('Control+a');await f.click({button:'right'});await p.locator('.win-commandbar-flyout [aria-label="'+label+'"]:visible').first().waitFor({timeout:10000});await p.keyboard.press('Escape')}
 await p.goto(url);await p.locator('#native .win-nav-back-button').waitFor({state:'attached',timeout:60000})
 assert.equal(await back('native'),'\u540e\u9000');assert.equal(await back('scoped'),'Back')
 assert.equal(await p.locator('#defaultCommand').innerText(),'\u590d\u5236');assert.equal(await p.locator('#scopedCommand').innerText(),'Copy');assert.equal(await p.locator('#customCommand').innerText(),'Custom text')
 await p.locator('#defaultLink').click({button:'right'});await p.getByText('\u590d\u5236\u94fe\u63a5',{exact:true}).filter({visible:true}).first().waitFor();await p.keyboard.press('Escape')
 await p.locator('#scopedLink').click({button:'right'});await p.getByText('Copy link',{exact:true}).filter({visible:true}).first().waitFor();await p.keyboard.press('Escape')
 await checkMenu('defaultText','\u590d\u5236');await checkMenu('scopedText','Copy')
 await p.locator('#scopeChange').click();await p.waitForFunction(()=>document.querySelector('#scoped .win-nav-back-button')?.getAttribute('aria-label')==='\u540e\u9000')
 await p.goto(url+'?page=en-US');await p.locator('#native .win-nav-back-button').waitFor({state:'attached'});assert.equal(await back('native'),'Back')
 await p.goto(url+'?page=en-US&app=zh-CN');await p.locator('#native .win-nav-back-button').waitFor({state:'attached'});assert.equal(await back('native'),'\u540e\u9000')
 assert.deepEqual(errors,[]);console.log('Host UI language, browser fallback override, app locale, nested and reactive XAML Language, actual input context menus passed')
}finally{await b?.close();await server.close()}

