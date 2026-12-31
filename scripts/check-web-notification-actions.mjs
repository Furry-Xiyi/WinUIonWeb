import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import http from 'node:http'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const source = await fs.readFile(new URL('../src/system/shellNotifications.ts', import.meta.url), 'utf8')
const compiled = ts.transpile(source, { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext })
const workerSource = await fs.readFile(process.env.GALLERY_SW_FILE ??
  fileURLToPath(new URL('../../WinUIonWebGallery/public/gallery-notifications-sw.js', import.meta.url)), 'utf8')
const registrationSource = await fs.readFile(process.env.GALLERY_REGISTRATION_FILE ??
  fileURLToPath(new URL('../../WinUIonWebGallery/src/gallery/pages/notificationRegistration.ts', import.meta.url)), 'utf8')
const registrationModule = ts.transpile(registrationSource.replace('import.meta.env.BASE_URL', "'/app/'"), {
  target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
})
const html =`<!doctype html><button id="send">Send</button><script type="module">
import * as notifications from './notifications.js'
import { getNotificationRegistration } from './notificationRegistration.js'
window.marker = crypto.randomUUID()
window.notifications = notifications
window.received = []
window.unsubscribe = notifications.SubscribeWebNotificationAction(async () => {
  const response = await notifications.TakeWebNotificationActionAsync()
  if (response) window.received.push(response)
})
window.take = notifications.TakeWebNotificationActionAsync
window.setup = getNotificationRegistration
document.querySelector('#send').onclick = async () => {
  const n = notifications.GetWebNotificationFeatures()
  const Actions = n.Actions ? Array.from({length: Math.min(2,n.MaxActions)}, (_,i) => ({Id:'action-'+i,Text:'Choice '+i})) : []
  window.sendResult = await notifications.ShowAppNotificationAsync({
    Title:'WinUI Web action regression',Body:'Native button',Tag:'test-tag',LaunchUrl:location.href,Actions,
  },window.setup)
}
</script>`
const server = http.createServer((request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname
  response.setHeader('Cache-Control', 'no-store')
  if (path === '/app/gallery-notifications-sw.js') {
    response.setHeader('Content-Type', 'text/javascript')
    response.end(workerSource)
  } else if (path === '/app/notificationRegistration.js') {
    response.setHeader('Content-Type', 'text/javascript')
    response.end(registrationModule)
  } else if (path === '/app/notifications.js') {
    response.setHeader('Content-Type', 'text/javascript')
    response.end(compiled)
  } else if (path === '/app/') {
    response.setHeader('Content-Type', 'text/html; charset=utf-8')
    response.end(html)
  } else { response.statusCode = 404; response.end() }
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const url = 'http://127.0.0.1:' + server.address().port + '/app/#/test'
let browser
try {
  browser = await chromium.launch({ channel: 'msedge', headless: true })
  const context = await browser.newContext()
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(url.replace('#/test', '#/initial'))
  await page.waitForFunction(() => window.notifications)
  // SPA hash navigation: the active document location changes even if
  // WindowClient.url continues to report the original #/initial fragment.
  await page.evaluate(() => { location.hash = '#/test' })
  await page.waitForURL(url)
  assert.equal(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length), 0)
  const caps = await page.evaluate(() => window.notifications.GetWebNotificationFeatures())
  assert.equal(caps.Progress || caps.TextInput || caps.SelectionInput || caps.ContextMenu || caps.Sound || caps.Controls, false)
  const reported = await page.evaluate(() => Notification.maxActions || 0)
  assert.equal(caps.MaxActions, Math.min(reported, 5))
  assert.equal(caps.Actions, caps.MaxActions > 0)
  assert.equal(await page.evaluate(() => window.take()), null)

  await context.grantPermissions(['notifications'])
  await page.locator('#send').click()
  await page.waitForFunction(() => window.sendResult === 'Shown')
  await page.waitForFunction(async () => (await (await navigator.serviceWorker.getRegistration()).getNotifications()).length === 1)
  const result = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.getRegistration()
    const [n] = await reg.getNotifications()
    return { actions: Array.from(n.actions || []), ids: n.data.WinUIActionIds, tag: n.tag, icon: n.icon }
  })
  const expected = Array.from({ length: Math.min(2, caps.MaxActions) }, (_,i) => 'action-'+i)
  assert.deepEqual(result.actions.map(a => a.action), expected)
  assert.deepEqual(result.ids ?? [], expected)
  assert.equal(result.tag, 'test-tag')
  assert.equal(result.icon, '')

  // Unsupported controls must be rejected before invoking the service worker.
  const rejected = await page.evaluate(async () => {
    const n = window.notifications
    const shouldNotRegister = () => { throw new Error('Invalid action reached the worker') }
    const max = n.GetWebNotificationFeatures().MaxActions
    const actions = [
      [{Id:'a',Text:'A',InputId:'text'}],
      [{Id:'a',Text:'A',Placement:'ContextMenu'}],
      [{Id:'a',Text:'A',Style:'Critical'}],
      [{Id:'__proto__',Text:'A'}], [{Id:'constructor',Text:'A'}], [{Id:'prototype',Text:'A'}],
      [{Id:'invalid space',Text:'A'}], [{Id:'a'.repeat(41),Text:'A'}],
      Array.from({length:max+1},(_,i)=>({Id:'a'+i,Text:'A'})),
    ]
    if (max >= 2) actions.push([{Id:'a',Text:'A'},{Id:'a',Text:'B'}])
    return await Promise.all(actions.map(Actions => n.ShowAppNotificationAsync({Title:'Invalid',Actions},shouldNotRegister)))
  })
  assert.ok(rejected.every(r => r === 'Unsupported'))

  if (expected.length) {
    const worker = context.serviceWorkers()[0]
    assert.ok(worker, 'actual browser worker must exist')
    async function dispatch(action, launchUrl, ids) {
      // This step exercises the real registered worker and IndexedDB; Chromium's
      // native OS button click isn't automated by Playwright. A synthetic worker
      // event deliberately supplies the user-activation-only focus primitive.
      await worker.evaluate(async ({ action, launchUrl, ids }) => {
        const [notification] = await self.registration.getNotifications()
        const data = launchUrl === undefined ? notification.data : { LaunchUrl: launchUrl, WinUIActionIds: ids }
        const waits = []
        const fakeNotification = { data, tag: notification.tag, close() {} }
        const event = new Event('notificationclick')
        Object.defineProperties(event, {
          notification: { value: fakeNotification }, action: { value: action },
          waitUntil: { value: promise => waits.push(promise) },
        })
        const oldFocus = WindowClient.prototype.focus
        const oldOpen = Clients.prototype.openWindow
        try {
          WindowClient.prototype.focus = async function () { return this }
          Clients.prototype.openWindow = async function () {
            const clients = await this.matchAll({ type: 'window', includeUncontrolled: true })
            return clients[0]
          }
          self.dispatchEvent(event)
          await Promise.all(waits)
        } finally {
          WindowClient.prototype.focus = oldFocus
          Clients.prototype.openWindow = oldOpen
        }
      }, { action, launchUrl, ids })
    }
    const originalMarker = await page.evaluate(() => window.marker)
    await dispatch(expected[0])
    await page.waitForFunction(() => window.received.length === 1, undefined, { timeout: 5000 })
    assert.equal(await page.evaluate(() => window.marker), originalMarker, 'same-route notification click must not reload the document')
    assert.deepEqual(await page.evaluate(() => window.received), [{ ActionId: expected[0], Inputs: {}, Tag: 'test-tag' }])
    assert.equal(await page.evaluate(() => window.take()), null)
    // Unrecognized action IDs and cross-origin/out-of-scope route are not accepted.
    await dispatch('unrecognized')
    await dispatch(expected[0], 'https://outside.invalid/', expected)
    await dispatch(expected[0], new URL('/elsewhere/', url).href, expected)
    assert.equal(await page.evaluate(() => window.take()), null)

    // No subscriber at click time: action persisted and can be read after app reload.
    await page.evaluate(() => window.unsubscribe())
    await dispatch(expected.at(-1))
    await page.reload()
    await page.waitForFunction(() => window.notifications)
    const cold = await page.evaluate(() => window.take())
    assert.deepEqual(cold, { ActionId: expected.at(-1), Inputs: {}, Tag: 'test-tag' })
    assert.equal(await page.evaluate(() => window.take()), null)

    // A different same-origin destination must still use real navigation.
    // Only focus/openWindow (user-activation-gated APIs) are stubbed above.
    const other = new URL('#/other', url).href
    await dispatch(expected[0], other, expected)
    await page.waitForURL(other)
    await page.waitForFunction(() => window.notifications)
    const otherResult = await page.evaluate(async () => (await window.take()) ?? window.received[0])
    assert.deepEqual(otherResult, { ActionId: expected[0], Inputs: {}, Tag: 'test-tag' })
  }
  await page.evaluate(async () => {
    for (const n of await (await navigator.serviceWorker.getRegistration()).getNotifications()) n.close()
  })
  assert.deepEqual(errors, [])
  await context.close()
  const denied = await browser.newContext()
  const deniedPage = await denied.newPage()
  await deniedPage.goto(url)
  await deniedPage.waitForFunction(() => window.notifications)
  const session = await denied.newCDPSession(deniedPage)
  const { targetInfo } = await session.send('Target.getTargetInfo')
  await session.send('Browser.setPermission', { permission: { name: 'notifications' }, setting: 'denied', origin: new URL(url).origin, browserContextId: targetInfo.browserContextId })
  const deniedCaps = await deniedPage.evaluate(async () => ({
    caps: window.notifications.GetWebNotificationFeatures(),
    result: await window.notifications.ShowAppNotificationAsync({ Title: 'Denied' }, () => { throw Error('Unexpected worker registration') }),
    registrations: (await navigator.serviceWorker.getRegistrations()).length,
  }))
  assert.equal(deniedCaps.caps.Actions, false)
  assert.equal(deniedCaps.result, 'Denied')
  assert.equal(deniedCaps.registrations, 0)
  await denied.close()
  console.log(JSON.stringify({ pass: true, nativeWebActions: caps.MaxActions, displayed: expected,
    workerBridge: expected.length ? 'real worker + IndexedDB verified with synthetic notificationclick dispatch' : 'not supported in this browser',
    deniedPermission: true, unsupportedControlsRejected: true }))
} finally {
  await browser?.close()
  await new Promise(resolve => server.close(resolve))
}