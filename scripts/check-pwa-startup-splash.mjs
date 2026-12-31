import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build, preview } from 'vite'
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const temporary = await mkdtemp(path.join(os.tmpdir(), 'winui-startup-splash-'))
const root = process.cwd()
const lib = path.join(temporary, 'lib')
const fixture = path.join(temporary, 'fixture')
let server, browser
try {
  // Build the two independent real library entry points with production
  // minification: the serialized function must not rely on bundler helpers.
  await build({ configFile: false, root, logLevel: 'error', build: {
    outDir: lib, lib: { entry: { 'startup-splash': path.join(root,'src/startupSplash.ts'), 'startup-splash-plugin': path.join(root,'src/startupSplashPlugin.ts') }, formats:['es'], fileName: (_,entry) => entry+'.js' },
  }})
  const { winUIStartupSplash } = await import(pathToFileURL(path.join(lib,'startup-splash-plugin.js')).href)
  await mkdir(fixture)
  await writeFile(path.join(fixture,'index.html'), '<!doctype html><html><head><link rel="icon" href="./icon.svg"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><main id="app"></main><script type="module" src="./main.js"></script></body></html>')
  await writeFile(path.join(fixture,'icon.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="blue"/></svg>')
  await writeFile(path.join(fixture,'main.js'), "import { beginPwaStartupSplash, getPwaStartupSplash } from '../lib/startup-splash.js'; const initial = getPwaStartupSplash(); window.adopted = initial === beginPwaStartupSplash(); window.ready = () => { document.querySelector('#app').textContent = 'First route ready'; return getPwaStartupSplash()?.ready() };")
  await build({configFile:false, root:fixture, base:'/WinUIonWeb/', plugins:[winUIStartupSplash()],logLevel:'error'})
  const html=await readFile(path.join(fixture,'dist/index.html'),'utf8')
  assert.match(html, /src="\/WinUIonWeb\/winui-startup-splash.js"/)
  assert.match(html, /href="\/WinUIonWeb\/winui-startup-splash.css"/)
  const modulePath=html.match(/src="(\/WinUIonWeb\/assets\/[^"]+\.js)"/)?.[1]
  assert.ok(modulePath,html)
  server=await preview({configFile:false, root:fixture, base:'/WinUIonWeb/',preview:{host:'127.0.0.1',port:0}})
  const url='http://127.0.0.1:'+server.httpServer.address().port+'/WinUIonWeb/'
  browser=await chromium.launch({channel:'msedge',headless:true})
  for(const [mode,dark,reduced] of [
    ['browser',false,false], ['fullscreen',true,false], ['standalone',false,false], ['standalone',true,false], ['window-controls-overlay',true,false], ['minimal-ui',false,true], ['ios',true,false]
  ]){
    const page=await browser.newPage({viewport:{width:900,height:700},colorScheme: dark?'dark':'light',reducedMotion: reduced?'reduce':'no-preference'})
    const errors=[];page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(mode=>{
      const native=window.matchMedia.bind(window)
      window.matchMedia=query=> {
        const source=native(query)
        const match=query.match(/^\(display-mode: (.+)\)$/)
        if (match) Object.defineProperty(source,'matches',{value:match[1]===mode,configurable:true})
        return source
      }
      if(mode==='ios') Object.defineProperty(navigator,'standalone',{value:true})
    },mode)
    let release
    const gate=new Promise(r=>release=r)
    await page.route('**'+modulePath,async route=>{await gate;await route.continue()})
    await page.goto(url,{waitUntil:'commit'})
    const hasSplash=mode!=='browser'&&mode!=='fullscreen'
    const cover=page.locator('#winui-pwa-startup')
    if(hasSplash){
      await cover.waitFor({state:'visible'})
      await cover.locator('img').waitFor()
      await page.waitForFunction(()=>document.querySelector('#winui-pwa-startup img')?.naturalWidth>0)
      const state=await cover.evaluate(el=>({theme:el.getAttribute('data-system-theme'),bg:getComputedStyle(el).backgroundColor,icon:[el.firstElementChild.clientWidth,el.firstElementChild.clientHeight],view:[el.clientWidth,el.clientHeight]}))
      assert.deepEqual(state,{theme:dark?'dark':'light',bg:dark?'rgb(32, 32, 32)':'rgb(243, 243, 243)',icon:[96,96],view:[900,700]})
      assert.equal(await page.evaluate(()=>typeof window.ready),'undefined')
      if (mode==='standalone'&&dark) {
        await page.emulateMedia({colorScheme:'light'})
        await page.waitForFunction(()=>document.querySelector('#winui-pwa-startup').getAttribute('data-system-theme')==='light')
      }
    }else{
      await page.waitForTimeout(150)
      assert.equal(await cover.count(),0)
    }
    release()
    await page.waitForFunction(()=>typeof window.ready==='function')
    assert.equal(await page.evaluate(()=>window.adopted),true)
    assert.equal(await cover.count(),hasSplash?1:0)
    await page.evaluate(()=>window.ready())
    await cover.waitFor({state:'detached'})
    assert.equal(await page.locator('#app').textContent(),'First route ready')
    assert.equal(await page.locator('html').getAttribute('data-winui-startup-active'),null)
    assert.deepEqual(errors,[])
    await page.close()
    console.log('PASS PWA splash',mode,dark?'dark':'light',reduced?'reduced':'normal')
  }
} finally {
  await browser?.close()
  if(server)await new Promise(r=>server.httpServer.close(r))
  await rm(temporary,{recursive:true,force:true})
}
