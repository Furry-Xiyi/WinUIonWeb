import type { Plugin, ResolvedConfig } from 'vite'
import { beginPwaStartupSplash, type StartupSplashOptions } from './startupSplash'
import css from './styles/startupSplash.css?inline'

/** Optional first-paint adapter. Emits a standalone pre-app script and style,
 * so an installed PWA does not wait for the Vue/application bundle.
 * Browser tabs and native desktop scheme URLs take the no-op path. */
export function winUIStartupSplash(options: StartupSplashOptions = {}): Plugin {
  let config: ResolvedConfig
  const jsFile = 'winui-startup-splash.js'
  const cssFile = 'winui-startup-splash.css'
  const js = '(' + beginPwaStartupSplash.toString() + ')(' + JSON.stringify({ icon: options.icon, label: options.label }) + ');'
  return {
    name: 'winuionweb-startup-splash',
    configResolved(resolved) { config = resolved },
    buildStart() {
      if (config.command !== 'build') return
      this.emitFile({ type: 'asset', fileName: jsFile, source: js })
      this.emitFile({ type: 'asset', fileName: cssFile, source: css })
    },
    configureServer(server) {
      // Vite's base middleware can strip the base prefix before this handler;
      // recognize the two exact names with or without that prefix.
      server.middlewares.use((req, res, next) => {
        const url = (req.url || '').split('?')[0]
        const base = config.base.endsWith('/') ? config.base : config.base + '/'
        if (url === '/' + jsFile || url === base + jsFile) {
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8'); res.end(js); return
        }
        if (url === '/' + cssFile || url === base + cssFile) {
          res.setHeader('Content-Type', 'text/css; charset=utf-8'); res.end(css); return
        }
        next()
      })
    },
    transformIndexHtml: {
      order: 'post',
      handler() {
        const base = config.base || './'
        const prefix = base.endsWith('/') ? base : base + '/'
        return [
          { tag: 'link', attrs: { rel: 'stylesheet', href: prefix + cssFile, 'data-winui-startup-css': '' }, injectTo: 'head' },
          { tag: 'script', attrs: { src: prefix + jsFile }, injectTo: 'head' },
        ]
      }
    }
  }
}
