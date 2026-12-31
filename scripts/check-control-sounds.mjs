import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const fixture = 'virtual:control-sound-test'
const html = '<!doctype html><html><body><div id="root"></div><script type="module" src="/@id/' + fixture + '"></script></body></html>'
const harness = `
import { createApp, h, ref } from 'vue'
import WinUIOnWeb, { StackPanel, Button, ToggleSwitch, CheckBox, ComboBox, Flyout, CommandBarFlyout, AppBarButton, ContentDialog, FlipView, DatePicker, TimePicker, CalendarDatePicker, Expander, MenuFlyout, ElementSoundPlayer, ElementSoundPlayerState } from '/src/index.ts'
import { MenuFlyoutItem } from '/src/runtime.ts'
const dialog = ref(null)
const flyout = ref(null)
const menu = ref(null)
const combo = ref(null)
const flip = ref(null)
const toggle = ref(null)
const commandFlyout = ref(null)
const makeButton = (Content, extra = {}, slots) => h(Button, { Content, ...extra }, slots)
const app = createApp({
  setup() {
    Object.assign(window, {
      soundOn() { ElementSoundPlayer.State = ElementSoundPlayerState.On },
      soundOff() { ElementSoundPlayer.State = ElementSoundPlayerState.Off },
      setToggle() { toggle.value.IsOn = true },
      resetFlip() { flip.value.SelectedIndex = 0 },
      dismissDialog() { dialog.value.Hide() },
      setFlyoutMode(which,mode) { (which==='flyout'?flyout:commandFlyout).value.ElementSoundMode=mode },
      showFlyout(which) { (which==='flyout'?flyout:commandFlyout).value.ShowAt(document.getElementById('blank')) },
      hideFlyout(which) { (which==='flyout'?flyout:commandFlyout).value.Hide(false) },
    })
    return () => [
      makeButton('Click me'),
      makeButton('Quiet', { ElementSoundMode: 'Off' }),
      makeButton('Focus only', { ElementSoundMode: 'FocusOnly' }),
      makeButton('Disabled', { IsEnabled: false }),
      makeButton('Open flyout', { onClick: (sender) => flyout.value.ShowAt(sender.Element) }),
      h(Flyout, { ref: flyout }, { default: () => h('div', 'Flyout content') }),
      h(CommandBarFlyout,{ref:commandFlyout,AlwaysExpanded:true,AllowFocusOnInteraction:false},{default:()=>h(AppBarButton,{Label:'Command',Icon:'Accept'})}),
      makeButton('Open dialog', { onClick: () => dialog.value.ShowAsync() }),
      h(ContentDialog, { Title: 'Test dialog', CloseButtonText: 'Dismiss dialog', ref: dialog }),
      h(ToggleSwitch, { ref: toggle, OffContent: 'Switch Off', OnContent: 'Switch On' }),
      h(CheckBox, { Content: 'Check me' }),
      h(ComboBox, { ItemsSource: ['A', 'B'], ref: combo, Width: 160 }),
      h(FlipView, { ref: flip, ItemsSource: ['First', 'Second'], Width: 200, Height: 80 }),
      h(DatePicker, { Width: 220 }),
      h(TimePicker, { Width: 220 }),
      h(CalendarDatePicker, { Width: 220 }),
      h(Expander, { Header: 'Expand me', Content: 'Expanded text' }),
      makeButton('Open menu', { onClick: (sender) => menu.value.ShowAt(sender.Element) }),
      h(MenuFlyout, { ref: menu }, { default: () => h(MenuFlyoutItem, { Text: 'Run command' }) }),
      h(StackPanel,{ElementSoundMode:'Off'},{default:()=>[makeButton('Inherited silent'),makeButton('Explicit audible',{ElementSoundMode:'Default'})]}),
      h('div', { id: 'blank', tabindex: 0 }, 'Blank'),
    ]
  }
})
app.use(WinUIOnWeb)
app.mount('#root')
`
const server = await createServer({
  root: fileURLToPath(new URL('../', import.meta.url)),
  configFile: fileURLToPath(new URL('../vite.lib.config.ts', import.meta.url)),
  server: { host: '127.0.0.1', port: 0, watch: null },
  plugins: [{
    name: 'sound-test-fixture',
    resolveId(id) { if (id === fixture) return '\0' + id },
    load(id) { if (id === '\0' + fixture) return harness },
    configureServer(dev) { dev.middlewares.use('/sound-fixture', (_req, res) => { res.setHeader('Content-Type', 'text/html'); res.end(html) }) },
  }],
})
await server.listen()
const browser = await chromium.launch({ channel: 'msedge' })
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 760 } })
  await page.addInitScript(() => {
    window.cues = []
    const original = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.cues.push(Math.round(this.buffer.length / this.buffer.sampleRate * 96000))
      return original.apply(this, args)
    }
  })
  page.setDefaultTimeout(10000)
  page.setDefaultNavigationTimeout(45000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port + '/sound-fixture')
  const button = (name) => page.getByRole('button', { name, exact: true })
  await button('Click me').click().catch(error => { throw new Error(errors.join('; '), { cause: error }) })
  await page.waitForTimeout(100)
  assert.deepEqual(await page.evaluate(() => window.cues), []) // Auto is silent.
  await page.evaluate(() => window.soundOn())
  const cues = () => page.evaluate(() => window.cues.slice())
  const waitFor = async (start, expected) => {
    if (expected !== null) await page.waitForFunction(({ start }) => window.cues.length > start, { start })
    await page.waitForTimeout(100)
    const heard = (await cues()).slice(start)
    if (expected === null) assert.deepEqual(heard, [])
    else {
      assert.equal(heard.length, 1, 'Duplicate sound: ' + heard)
      assert.ok(Math.abs(heard[0] - expected) < 8, `Expected ${expected}, heard ${heard}`)
    }
  }
  async function action(run, expected) { const before = (await cues()).length; await run(); await waitFor(before, expected) }
  await action(() => button('Click me').click(), 48978)
  await action(() => button('Click me').press('Space'), 48978)
  await action(() => button('Quiet').click(), null)
  await action(() => button('Focus only').click(), null)
  await action(() => button('Quiet').click(), null)
  await action(() => page.keyboard.press('Tab'), 4276)
  await action(() => button('Focus only').press('Space'), null)
  await action(() => page.locator('#blank').click(), null)
  await action(() => page.getByRole('switch').click(), 48978)
  await action(() => page.getByRole('switch').press('Space'), 48978)
  await action(() => page.evaluate(() => window.setToggle()), null)
  await action(() => page.getByRole('checkbox').click(), 48978)
  await action(() => page.locator('.win-combo-box button').first().click(), 79024)
  await action(() => page.keyboard.press('Escape'), 61358)
  for (const which of ['flyout','command']) {
    await page.evaluate(which=>window.setFlyoutMode(which,'Off'),which)
    await action(()=>page.evaluate(which=>window.showFlyout(which),which),null)
    await action(()=>page.evaluate(which=>window.hideFlyout(which),which),null)
    await page.waitForTimeout(250)
    await page.evaluate(which=>window.setFlyoutMode(which,'Default'),which)
    await action(()=>page.evaluate(which=>window.showFlyout(which),which),79024)
    await action(()=>page.evaluate(which=>window.hideFlyout(which),which),61358)
    await page.waitForTimeout(250)
  }
  await action(() => button('Open flyout').click(), 79024)
  await action(() => page.keyboard.press('Escape'), 61358)
  await action(() => button('Open dialog').click(), 79024)
  await action(() => button('Dismiss dialog').click(), 61358)
  await page.locator('.win-flip-view').hover()
  await action(() => page.locator('.flip-btn.next').click(), 30956)
  await action(() => page.locator('.win-flip-view').press('ArrowLeft'), 35328)
  for (const picker of ['.win-date-picker .picker-button', '.time-picker .picker-button', '.picker-hit-target']) {
    await action(() => page.locator(picker).click(), 79024)
    await action(() => page.keyboard.press('Escape'), 61358)
  }
  await action(() => page.locator('.win-expander-header').click(), 48978)
  await action(() => button('Open menu').click(), 79024)
  await action(() => page.getByRole('menuitem', { name: 'Run command' }).press('Enter'), 61358)
  await action(() => button('Inherited silent').click(), null)
  await action(() => button('Explicit audible').click(), 48978)
  await action(() => page.evaluate(() => window.soundOff()), null)
  await action(() => button('Click me').click(), null)
  assert.deepEqual(errors, [])
  console.log('Edge: control Invoke, dropdown/flyout/dialog Show and Hide, no duplicate cues, programmatic updates and Off stay silent')
} finally {
  await browser.close()
  await server.close()
}
