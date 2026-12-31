import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const fixture = 'virtual:dialog-window-cancel-test'
const html = '<!doctype html><html><body><div id="root"></div><script type="module" src="/@id/' + fixture + '"></script></body></html>'
const harness = `
import { createApp, h, ref } from 'vue'
import WinUIOnWeb, { Button, ContentDialog } from '/src/index.ts'
import { registerContentDialogCancel } from '/src/components/contentDialogRuntime.ts'
const dialog = ref(null)
const shown = ref(true)
window.dialogResults = []
window.closeCount = 0
window.primaryCount = 0
window.extraCancelCount = 0
window.preventClose = false
const app = createApp({
  setup() {
    Object.assign(window, {
      showDialog() { dialog.value.ShowAsync().then(result => dialogResults.push(result)) },
      unloadDialog() { shown.value = false },
      mountDialog() { shown.value = true },
      registerTop() { window.releaseTop = registerContentDialogCancel(window, () => { extraCancelCount++ }) },
      cancelNext() { window.preventClose = true },
    })
    return () => [
      h(Button, { Content: 'Open dialog', onClick: () => showDialog() }),
      shown.value ? h(ContentDialog, {
        Title: 'Test dialog', PrimaryButtonText: 'Confirm', CloseButtonText: 'Dismiss dialog',
        DefaultButton: 'Primary', ref: dialog,
        onCloseButtonClick: (_sender, args) => { closeCount++; if (window.preventClose) {args.Cancel = true; window.preventClose = false} },
        onPrimaryButtonClick: () => { primaryCount++ }
      }, { default: () => h('input', { id: 'dialog-input', 'aria-label':'Dialog input', onKeydown: event => { if (event.key === 'Escape' && event.shiftKey) event.preventDefault() } }) }) : null,
    ]
  }
})
app.use(WinUIOnWeb)
app.mount('#root')
`
const server = await createServer({
  root: fileURLToPath(new URL('../', import.meta.url)),
  configFile: fileURLToPath(new URL('../vite.lib.config.ts', import.meta.url)),
  server: { host:'127.0.0.1', port:0, watch:null },
  plugins:[{
    name:'dialog-cancel-fixture',
    resolveId(id) { if (id === fixture) return '\0' + id },
    load(id) { if (id === '\0' + fixture) return harness },
    configureServer(dev) { dev.middlewares.use('/dialog-window-cancel-fixture', (_req,res) => { res.setHeader('Content-Type','text/html'); res.end(html) }) },
  }],
})
await server.listen()
const browser = await chromium.launch({ channel:'msedge', headless:true })
try {
  const page = await browser.newPage({ viewport:{width:900,height:680} })
  const errors = []
  page.on('pageerror',error=>{ if (!/^ResizeObserver loop completed with undelivered notifications\.$/.test(error.message)) errors.push(error.message) })
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port + '/dialog-window-cancel-fixture')
  const modal = page.locator('.content-dialog')
  const input = page.locator('#dialog-input')
  const open = page.getByRole('button', {name:'Open dialog',exact:true})
  const show = async () => {
    await open.click({timeout:60000})
    await modal.waitFor({state:'visible'})
    await page.waitForFunction(()=>document.activeElement?.id==='dialog-input')
  }
  const blur = async () => {
    assert.equal(await page.evaluate(()=>{ document.activeElement?.blur(); return document.activeElement === document.body }),true)
  }
  const checkClosed = async (count) => {
    await modal.waitFor({state:'detached'})
    await page.waitForFunction(n=>window.dialogResults.length===n,count)
    assert.equal(await page.evaluate(()=>dialogResults.at(-1)),'None')
  }
  await show()
  // Preserve existing initial focus and modal tab trap.
  assert.equal(await input.evaluate(e=>document.activeElement===e),true)
  await page.keyboard.press('Shift+Tab')
  assert.equal(await page.evaluate(()=>document.activeElement?.textContent.trim()),'Dismiss dialog')
  await page.keyboard.press('Tab')
  assert.equal(await input.evaluate(e=>document.activeElement===e),true)
  // Nested widgets may prevent cancel before it bubbles to the window.
  await page.keyboard.press('Shift+Escape')
  assert.equal(await modal.isVisible(),true)
  assert.equal(await page.evaluate(()=>closeCount),0)
  // Reproduce the reported loss of focus: the document itself receives Escape.
  await blur()
  await page.keyboard.press('Escape')
  await checkClosed(1)
  assert.equal(await page.evaluate(()=>closeCount),1)
  await show()
  await blur()
  await page.evaluate(()=>registerTop())
  await page.keyboard.press('Escape')
  assert.equal(await page.evaluate(()=>extraCancelCount),1)
  assert.equal(await modal.isVisible(),true)
  await page.evaluate(()=>releaseTop())
  // A repeated key must not close the next dialog; an independent Back does.
  const held = await page.evaluate(()=>document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',repeat:true,bubbles:true,cancelable:true})))
  assert.equal(held,false)
  assert.equal(await page.evaluate(()=>closeCount),1)
  const acceptedBack = await page.evaluate(()=>document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'BrowserBack',bubbles:true,cancelable:true})))
  assert.equal(acceptedBack,false)
  await checkClosed(2)
  await show()
  await blur()
  await page.evaluate(()=>cancelNext())
  await page.keyboard.press('Escape')
  assert.equal(await page.evaluate(()=>closeCount),3)
  assert.equal(await modal.isVisible(),true)
  await page.keyboard.press('Alt+ArrowLeft')
  await checkClosed(3)
  assert.equal(await page.evaluate(()=>closeCount),4)
  // A closed or unmounted dialog must not monopolize future Escape presses.
  const after = await page.evaluate(()=>document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true})))
  assert.equal(after,true)
  await show()
  await page.evaluate(()=>unloadDialog())
  await checkClosed(4)
  assert.equal(await page.evaluate(()=>document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}))),true)
  // Startup dialog has no opener. Mouse dismissal must leave window focus,
  // not synthesize a focus ring on the first underlying control.
  await page.evaluate(()=>mountDialog())
  await page.waitForTimeout(100)
  await blur()
  await page.evaluate(()=>showDialog())
  await modal.waitFor({state:'visible'})
  await page.getByRole('button',{name:'Dismiss dialog',exact:true}).click()
  await checkClosed(5)
  assert.equal(await page.evaluate(()=>document.activeElement===document.body),true)
  assert.equal(await open.evaluate(e=>e.matches(':focus-visible')),false)
  await page.keyboard.press('Tab')
  assert.equal(await open.evaluate(e=>document.activeElement===e&&e.matches(':focus-visible')),true)
  // Keyboard Escape restores an actual keyboard opener.
  await page.keyboard.press('Enter')
  await modal.waitFor({state:'visible'})
  await page.keyboard.press('Escape')
  await checkClosed(6)
  assert.equal(await open.evaluate(e=>document.activeElement===e&&e.matches(':focus-visible')),true)
  // Pointer-opened dialog restores logical focus without a keyboard ring.
  await show()
  await page.getByRole('button',{name:'Dismiss dialog',exact:true}).click()
  await checkClosed(7)
  assert.equal(await open.evaluate(e=>document.activeElement===e&&!e.matches(':focus-visible')),true)
  console.log('ContentDialog startup/no-opener, keyboard and pointer focus restoration passed.')
  assert.deepEqual(errors,[])
  console.log('ContentDialog Window-level Cancel: real Escape with BODY focused; BrowserBack and Alt+Left; only stack top; nested handled events; Tab loop; close veto; unmount cleanup all passed.')
} finally { await browser.close(); await server.close() }
