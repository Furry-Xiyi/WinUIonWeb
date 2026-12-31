import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1000,height:800}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/itemscontrol-group-fixture.html')
 const root=p.locator('#grouped'),groups=root.locator('.win-items-group')
 await groups.first().waitFor();assert.equal(await groups.count(),2)
 assert.deepEqual(await root.locator('.group-header').allInnerTexts(),['One','Two'])
 assert.deepEqual(await root.locator('.group-item').allInnerTexts(),['Alpha','Beta','Gamma','Delta'])
 const a=await groups.first().locator('.group-item').nth(0).boundingBox(),c=await groups.first().locator('.group-item').nth(1).boundingBox()
 assert.equal(a.y,c.y);assert.ok(c.x>a.x+a.width)
 await p.locator('#toggle').click();assert.equal(await groups.count(),3);assert.deepEqual(await root.locator('.group-header').allInnerTexts(),['One','Empty','Two'])
 await p.locator('#add').click();assert.deepEqual(await groups.first().locator('.group-item').allInnerTexts(),['Alpha','Beta','Epsilon'])
 assert.deepEqual(await p.locator('#plain .plain-item').allInnerTexts(),['Plain','Data'])
 for(const id of ['#custom-grid','#custom-list']){assert.equal(await p.locator(id).getByText('Record A',{exact:true}).count(),1);assert.equal(await p.locator(id).getByText('Record B',{exact:true}).count(),1);assert.equal(await p.locator(id).getByText('Custom group',{exact:true}).count(),1)}
 assert.deepEqual(errors,[]);console.log('ItemsControl actual CollectionViewSource grouped headers, per-group panel geometry, reactive empty visibility, added item, plain source invariant PASS')
}finally{await b?.close();await s.close()}
