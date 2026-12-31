/** The in-document startup surface for installed PWAs. No work is performed
 * in browser tabs. Native desktop hosts can provide their own first-paint
 * cover before loading the document, as the Gallery Electron host does. */
export interface StartupSplashOptions {
  /** App icon URL. Defaults to the document's app icon link. */
  icon?: string
  /** Accessible startup label; defaults to the system language. */
  label?: string
  /** For lazy routers, complete the cover explicitly after the first route. */
  manualReady?: boolean
}
export interface StartupSplashController {
  readonly active: boolean
  ready(): Promise<void>
  dismiss(): void
}
const key = Symbol.for('winuionweb.startupSplash')

/** Keep the bootstrap self-contained. The Vite adapter emits this very
 * function as a small classic script, before any Vue/application bundle. */
export function beginPwaStartupSplash(options: StartupSplashOptions = {}): StartupSplashController | undefined {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  if (window.top !== window || !/^https?:$/.test(location.protocol)) return
  const standalone = (navigator as Navigator & { standalone?: boolean }).standalone === true ||
    ['standalone', 'window-controls-overlay', 'minimal-ui'].some(mode => matchMedia('(display-mode: ' + mode + ')').matches)
  // Fullscreen also matches ordinary browser F11; it is intentionally excluded.
  if (!standalone) return
  const symbol = Symbol.for('winuionweb.startupSplash')
  const state = window as unknown as Record<symbol, StartupSplashController | undefined>
  if (state[symbol]) return state[symbol]
  const doc = document
  const root = doc.documentElement
  const id = 'winui-pwa-startup'
  const preferred = matchMedia('(prefers-color-scheme: dark)')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const language = navigator.language || ''
  const label = options.label || (/^zh(?:-|$)/i.test(language) ? '正在启动应用' : 'Starting application')
  let cover: HTMLElement | null = null
  let observer: MutationObserver | undefined
  let timeout: ReturnType<typeof setTimeout> | undefined
  let active = true, shownAt: number | undefined
  let finishing: Promise<void> | undefined
  const theme = () => {
    const dark = preferred.matches
    root?.setAttribute('data-winui-startup-theme', dark ? 'dark' : 'light')
    cover?.setAttribute('data-system-theme', dark ? 'dark' : 'light')
  }
  const mount = () => {
    if (!active || cover || !doc.body) return
    observer?.disconnect()
    cover = doc.createElement('div')
    cover.id = id
    cover.setAttribute('role', 'status')
    cover.setAttribute('aria-label', label)
    const icon = options.icon || doc.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]')?.href ||
      doc.querySelector<HTMLLinkElement>('link[rel~="icon"]')?.href
    if (icon) {
      const img = doc.createElement('img')
      img.alt = ''
      img.draggable = false
      img.src = icon
      img.addEventListener('error', () => img.remove(), { once: true })
      cover.append(img)
    }
    theme()
    doc.body.append(cover)
    // First rendered frame; optional icon/image/font decoding never blocks readiness.
    requestAnimationFrame(() => { if (shownAt === undefined) shownAt = performance.now() })
  }
  const dismiss = () => {
    if (!active) return
    active = false
    observer?.disconnect()
    preferred.removeEventListener('change', theme)
    if (timeout !== undefined) clearTimeout(timeout)
    cover?.remove()
    root?.removeAttribute('data-winui-startup-active')
    root?.removeAttribute('data-winui-startup-theme')
  }
  const nextPaint = () => new Promise<void>(resolve => {
    let done = false
    let timer: ReturnType<typeof setTimeout>
    const finish = () => { if (done) return; done = true; clearTimeout(timer); resolve() }
    timer = setTimeout(finish, 100)
    requestAnimationFrame(() => requestAnimationFrame(finish))
  })
  const controller: StartupSplashController = {
    get active() { return active },
    ready() {
      if (!active) return Promise.resolve()
      return finishing ??= (async () => {
        await nextPaint()
        if (!active) return
        if (reduced.matches || doc.hidden) { dismiss(); return }
        const left = Math.max(0, 160 - (performance.now() - (shownAt ?? performance.now())))
        if (left) await new Promise<void>(resolve => setTimeout(resolve, left))
        if (!active || !cover) { dismiss(); return }
        await new Promise<void>(resolve => {
          const finish = () => { dismiss(); resolve() }
          cover?.addEventListener('transitionend', finish, { once: true })
          cover?.setAttribute('data-ready', '')
          // transitionend is optional on a backgrounded or minimized window.
          setTimeout(finish, 220)
        })
      })()
    },
    dismiss,
  }
  state[symbol] = controller
  root?.setAttribute('data-winui-startup-active', '')
  theme()
  preferred.addEventListener('change', theme)
  mount()
  if (!cover) {
    observer = new MutationObserver(mount)
    observer.observe(root, { childList: true, subtree: true })
    doc.addEventListener('DOMContentLoaded', mount, { once: true })
  }
  // A failed application should not leave a permanently blocked document.
  timeout = setTimeout(dismiss, 30000)
  return controller
}
export function getPwaStartupSplash(): StartupSplashController | undefined {
  if (typeof window === 'undefined') return
  return (window as unknown as Record<symbol, StartupSplashController | undefined>)[key]
}
export function completePwaStartupSplash(): Promise<void> {
  return getPwaStartupSplash()?.ready() ?? Promise.resolve()
}
