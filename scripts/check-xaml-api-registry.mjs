import {createServer} from 'vite'
import vue from '@vitejs/plugin-vue'
import fs from 'node:fs'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue({features:{prodDevtools:true}})],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}})
await server.listen();let browser;
try{browser=await chromium.launch({channel:'msedge'});const p=await browser.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/xaml-api-registry-fixture.html');await p.waitForFunction(()=>!!window.auditMetadata);const m=await p.evaluate(()=>window.auditMetadata);fs.writeFileSync('artifacts/xaml-api-audit-1229/registry-runtime.json',JSON.stringify(m,null,2));console.log('runtime registry:',m.tags.length,'registered root names:',Object.keys(m.components).length,'public exports:',m.exports.length,'errors:',errors)}finally{await browser?.close();await server.close()}
