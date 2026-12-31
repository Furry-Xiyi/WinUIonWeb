import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1300,height:1600}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/collection-adornments-fixture.html')
 const region=(id,which)=>p.locator('#'+id+' [class~="win-'+(id.includes('grid')?'grid':'list')+'-'+which+'-presenter"]')
 for(const id of ['list','grid']){
   await region(id,'header').waitFor();assert.equal(await region(id,'header').innerText(),'Header A');assert.equal(await region(id,'footer').innerText(),'Footer A')
   const root=p.locator('#'+id),rows=root.locator('[aria-selected]');assert.equal(await rows.count(),18)
   await root.getByText('Item 0',{exact:true}).click();assert.equal(await root.locator('[aria-selected=true]').innerText(),'Item 0')
   const scroll=await region(id,'footer').evaluate(el=>{let parent=el.parentElement;while(parent&&!(parent.scrollHeight>parent.clientHeight&&getComputedStyle(parent).overflowY.match(/auto|scroll/)))parent=parent.parentElement;if(!parent)return null;const initial=el.getBoundingClientRect().top;parent.scrollTop=parent.scrollHeight;return {scroll:parent.scrollTop,initial,after:el.getBoundingClientRect().top,bottom:el.getBoundingClientRect().bottom,portBottom:parent.getBoundingClientRect().bottom}})
   console.log(id,scroll);assert.ok(scroll&&scroll.scroll>0&&scroll.initial>scroll.after&&scroll.bottom<=scroll.portBottom+2)
 }
 for(const id of ['inline','inline-grid']){assert.equal(await p.locator('#'+id+' [aria-selected]').count(),1);assert.match(await region(id,'header').innerText(),/header/);assert.match(await region(id,'footer').innerText(),/footer/)}
 await p.locator('#update').click()
 for(const id of ['list','grid']){assert.equal(await region(id,'header').innerText(),'Header B');assert.equal(await region(id,'footer').innerText(),'Footer B')}
 const animations=await p.evaluate(()=>[...document.querySelectorAll('#list .win-list-header-presenter,#list .win-list-footer-presenter,#grid .win-grid-header-presenter,#grid .win-grid-footer-presenter')].map(el=>el.getAnimations({subtree:true}).flatMap(a=>a.effect?.getKeyframes().map(k=>k.transform).filter(Boolean)??[])))
 console.log(animations);assert.ok(animations.every(a=>a.some(t=>/30px|16px|24px/.test(t))))
 await p.locator('#api').click();assert.equal(await region('list','header').innerText(),'Header C');assert.equal(await region('grid','footer').innerText(),'Footer C')
 await p.emulateMedia({reducedMotion:'reduce'});await p.locator('#update').click()
 assert.deepEqual(errors,[]);console.log('ListView and GridView header/footer scrolling, template/member content, structural exclusion, writable properties, actual transition offsets and selection PASS')
}finally{await b?.close();await s.close()}
