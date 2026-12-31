import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:null}, optimizeDeps:{include:['vue']}});await server.listen()
let browser
try {
 browser=await chromium.launch({channel:'msedge'});const page=await browser.newPage();let errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')console.error(m.text())});
 await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/xaml-uid-fixture.html');
 const expectText=async(id,value)=>{await page.waitForFunction(([id,v])=>document.querySelector(id)?.textContent.trim()===v,[id,value]);assert.equal((await page.locator(id).textContent()).trim(),value)};
 await expectText('#greeting','Hello');await expectText('#submit','Send');assert.equal(await page.locator('#submit').getAttribute('aria-label'),'Send form');
 assert.equal(await page.locator('#greeting').evaluate(e=>Math.round(e.getBoundingClientRect().width)),123);
 await expectText('#chinese-only','Markup only');await expectText('#missing','Default missing');await expectText('#bare','Default bare');await expectText('#fallback','English fallback');await expectText('#empty','');await expectText('#literal','{Binding Secret}');await expectText('#scope','你好');await expectText('#scope-fr','Bonjour');
 assert.deepEqual(await page.evaluate(()=>window.resourceFixture()),{locales:['en-US','zh-CN','fr-FR'],copy:'Old alias override',legacy:'Old alias override',cut:'Canonical Cut',fr:'fr-FR',frCopy:'Copier',frFallback:'Paste',frClose:'Fermer',format:'Rewind 3x',missing:'MissingResource',rgb:'Red'});
 await page.getByRole('combobox',{name:'Choose localized'}).waitFor();
 await page.getByRole('combobox',{name:'Editable localized'}).click({position:{x:10,y:10}});
 await page.getByRole('combobox',{name:'Editable localized'}).waitFor();
 await page.locator('#danger').click();assert.deepEqual(await page.evaluate(()=>window.clicks()),[1,0]);assert.equal(await page.locator('#danger').getAttribute('NavigateUri'),null);
 await page.locator('#menu-anchor').click();await page.getByRole('menuitem',{name:'Open'}).waitFor();await page.keyboard.press('Escape');
 assert.equal(await page.getByText('Localized row',{exact:true}).count(),3);
 await page.evaluate(()=>window.switchLocale());await expectText('#greeting','你好');await expectText('#chinese-only','仅中国资源');await expectText('#submit','发送');assert.equal(await page.locator('#submit').getAttribute('aria-label'),'发送表单');await expectText('#scope','你好');await expectText('#fallback','English fallback');
 await page.locator('#menu-anchor').click();await page.getByRole('menuitem',{name:'打开'}).waitFor();await page.keyboard.press('Escape');assert.equal(await page.getByText('本地化行',{exact:true}).count(),3);
 await page.evaluate(()=>window.switchLocale());await expectText('#greeting','Hello');await expectText('#chinese-only','Markup only');await expectText('#scope','你好');assert.deepEqual(errors,[]);console.log('Native-style x:Uid localized properties, fallback, attached properties, locale override, menu and DataTemplate PASS');
}finally{await browser?.close();await server.close()}
