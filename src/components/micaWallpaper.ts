import type { SystemBackdropConfig } from './systemBackdrop'
import type { SystemBackdropHostAdapter, SystemBackdropHostTarget } from './systemBackdropHostAdapter'
import { systemBackdropFallbackColor } from './systemBackdropBrush'

/** A local host supplies the wallpaper, not a screenshot or an image of other windows.
 * Geometry maps the wallpaper area into the renderer viewport, in CSS pixels. */
export interface MicaWallpaperViewportGeometry {
  /** Full display bounds (not its work area), in desktop device-independent pixels. */
  Display: { X: number; Y: number; Width: number; Height: number }
  /** Window client area, in the same device-independent pixel space. */
  Content: { X: number; Y: number; Width: number; Height: number }
  /** Unknown on hosts such as native Wayland that do not expose the global origin. */
  Origin: 'Known' | 'Unknown'
  /** Effective web-content zoom (1 = 100%); not the monitor's device pixel ratio. */
  ZoomFactor?: number
}
export interface MicaWallpaperViewport {
  X: number
  Y: number
  Width: number
  Height: number
  Positioning: 'Screen' | 'Centered'
}

export interface MicaWallpaperFrame {
  Revision: string
  Image: string
  X: number
  Y: number
  Width: number
  Height: number
  Fit?: 'cover' | 'contain' | 'stretch' | 'center' | 'tile'
  Fill?: string
  /** Optional host-measured geometry; takes precedence over legacy X/Y/Width/Height. */
  Geometry?: MicaWallpaperViewportGeometry
}
export interface MicaWallpaperSource {
  /** Translate a retained wallpaper texture instead of repainting background-position on each move. */
  CompositorMotion?: boolean
  Read(target: SystemBackdropHostTarget, theme: 'Light' | 'Dark'): Promise<MicaWallpaperFrame | null> | MicaWallpaperFrame | null
  /** Signals wallpaper changes or movement of the native window. */
  Subscribe?(target: SystemBackdropHostTarget, listener: () => void): () => void
  /** High-frequency movement: changes only placement, with no image read or effect reapplication. */
  SubscribeGeometry?(target: SystemBackdropHostTarget, listener: (geometry: MicaWallpaperViewportGeometry) => void): () => void
}

const finite = (n: number) => Number.isFinite(n) && Math.abs(n) <= 262144
/** Resolve wallpaper placement relative to the renderer, not the physical monitor pixel grid. */
export function resolveMicaWallpaperViewport(geometry: MicaWallpaperViewportGeometry): MicaWallpaperViewport | null {
  const { Display: d, Content: c, ZoomFactor: zoom = 1, Origin: origin } = geometry
  if (!d || !c || !finite(zoom) || zoom < 0.01 || zoom > 100 ||
      ![d.Width, d.Height, c.Width, c.Height].every(n => finite(n) && n > 0)) return null
  if (origin === 'Known') {
    if (![d.X, d.Y, c.X, c.Y].every(finite)) return null
    return { X: (d.X - c.X) / zoom, Y: (d.Y - c.Y) / zoom, Width: d.Width / zoom, Height: d.Height / zoom, Positioning: 'Screen' }
  }
  if (origin !== 'Unknown') return null
  // Unknown does not mean (0, 0). Use a stable centered wallpaper crop,
  // enlarging to cover if an unpositioned window exceeds the display.
  const cover = Math.max(1, c.Width / d.Width, c.Height / d.Height)
  const width = d.Width * cover, height = d.Height * cover
  return { X: (c.Width - width) / (2 * zoom), Y: (c.Height - height) / (2 * zoom),
    Width: width / zoom, Height: height / zoom, Positioning: 'Centered' }
}

function positionedWallpaper(frame: MicaWallpaperFrame | null): MicaWallpaperFrame | null {
  if (!frame?.Geometry) return frame
  const geometry = resolveMicaWallpaperViewport(frame.Geometry)
  return geometry ? { ...frame, ...geometry, Geometry: undefined } : null
}

const unit = (n: number | undefined, rest: number) => Number.isFinite(n) ? Math.max(0, Math.min(1, n!)) : rest
const plainColor = (color: string) => {
  const argb = /^#([\da-f]{2})([\da-f]{6})$/i.exec(color)
  return argb ? '#' + argb[2] + argb[1] : color
}
const isWallpaper = (frame: MicaWallpaperFrame) =>
  typeof frame.Revision === 'string' && frame.Revision.length <= 180 &&
  typeof frame.Image === 'string' && frame.Image.length <= 8_000_000 &&
  /^data:image\/(?:png|jpeg|webp);base64,[\da-z+/]+=*$/i.test(frame.Image) &&
  [frame.X, frame.Y, frame.Width, frame.Height].every(finite) && frame.Width > 0 && frame.Height > 0

const rendered = new WeakMap<Document, Map<string, Promise<string | null>>>()
const decode = (doc: Document, source: string): Promise<HTMLImageElement | null> => new Promise(resolve => {
  const img = doc.createElement('img')
  const timeout = doc.defaultView?.setTimeout(() => finish(null), 4000)
  function finish(result: HTMLImageElement | null) {
    if (timeout !== undefined) doc.defaultView?.clearTimeout(timeout)
    img.onload = img.onerror = null
    resolve(result)
  }
  img.onload = () => finish(img)
  img.onerror = () => finish(null)
  img.src = source
})

/** MIT reference: wherewhere/Mica-For-UWP (Copyright (c) 2021 wherewhere).
 * Use the Color/Luminosity effect order from BackdropMicaBrush, not screen blur. */
export async function composeMicaWallpaper(doc: Document, frame: MicaWallpaperFrame, theme: 'Light' | 'Dark', config: Extract<SystemBackdropConfig, { Type: 'Mica' }>): Promise<string | null> {
  const resolved = positionedWallpaper(frame)
  if (!resolved || !isWallpaper(resolved)) return null
  frame = resolved
  const alt = config.Kind === 'BaseAlt'
  const tint = plainColor(config.TintColor ?? (theme === 'Dark' ? alt ? '#0D0D0D' : '#202020' : alt ? '#DADADA' : '#F3F3F3'))
  // A fully opaque neutral Color blend removes all wallpaper chroma.
  // Keep that layer partial by default; the separate luminosity blend
  // normalizes brightness for legible light and dark WinUI content.
  // wherewhere applies LuminosityOpacity to the Color blend, then
  // TintOpacity to the Luminosity blend. The input there is already blurred
  // by DWM. Here the cached bitmap starts unblurred, so we soften it once below.
  const luminosity = unit(config.LuminosityOpacity, theme === 'Dark' ? alt ? 0.63 : 0.82 : alt ? 0.66 : 0.78)
  const tintOpacity = unit(config.TintOpacity, theme === 'Dark' ? alt ? 0.99 : 0.97 : 0.99)
  // The finished material carries color, not wallpaper detail. Downsample
  // before heavy blur to keep the wider desktop-space radius inexpensive.
  const scale = Math.min(1, 480 / Math.max(frame.Width, frame.Height))
  const w = Math.max(1, Math.round(frame.Width * scale))
  const h = Math.max(1, Math.round(frame.Height * scale))
  const key = JSON.stringify([frame.Revision, frame.Image.length, frame.Image.slice(-32), w, h, frame.Fit, frame.Fill, tint, tintOpacity, luminosity])
  let cache = rendered.get(doc)
  if (!cache) rendered.set(doc, cache = new Map())
  const previous = cache.get(key)
  if (previous) return previous
  const result = (async () => {
    const image = await decode(doc, frame.Image)
    if (!image?.naturalWidth || !image.naturalHeight) return null
    const layer = doc.createElement('canvas')
    layer.width = w; layer.height = h
    const ctx = layer.getContext('2d', { alpha: false })
    if (!ctx) return null
    ctx.fillStyle = '#000000'
    if (frame.Fill) ctx.fillStyle = frame.Fill
    ctx.fillRect(0, 0, w, h)
    const sw = image.naturalWidth, sh = image.naturalHeight
    if (frame.Fit === 'stretch') ctx.drawImage(image, 0, 0, w, h)
    else if (frame.Fit === 'tile') {
      const pat = ctx.createPattern(image, 'repeat')
      if (pat) {
        pat.setTransform({ a: scale, d: scale, b: 0, c: 0, e: 0, f: 0 })
        ctx.fillStyle = pat
        ctx.fillRect(0, 0, w, h)
      }
    } else {
      const f = frame.Fit === 'center' ? scale : frame.Fit === 'contain' ? Math.min(w / sw, h / sh) : Math.max(w / sw, h / sh)
      ctx.drawImage(image, (w - sw * f) / 2, (h - sh * f) / 2, sw * f, sh * f)
    }
    // One blur per wallpaper/zoom/palette, independent of window/element movement.
    const blurred = doc.createElement('canvas')
    blurred.width = w; blurred.height = h
    const out = blurred.getContext('2d', { alpha: false })
    if (!out) return null
    const px = Math.max(10, Math.round(Math.min(w, h) * .20))
    // Extend the input edges before blurring so the viewport has no dark halo.
    const pad = px * 3
    const padded = doc.createElement('canvas')
    padded.width = w + pad * 2; padded.height = h + pad * 2
    const edge = padded.getContext('2d', { alpha: false })
    if (!edge) return null
    const sx = [0, 0, w - 1], sy = [0, 0, h - 1]
    const srcWidths = [1, w, 1], srcHeights = [1, h, 1]
    const dx = [0, pad, w + pad], dy = [0, pad, h + pad]
    const dw = [pad, w, pad], dh = [pad, h, pad]
    for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++)
      edge.drawImage(layer, sx[col]!, sy[row]!, srcWidths[col]!, srcHeights[row]!, dx[col]!, dy[row]!, dw[col]!, dh[row]!)
    out.filter = 'blur(' + px + 'px)'
    out.drawImage(padded, -pad, -pad)
    out.filter = 'none'
    out.fillStyle = '#202020'
    out.fillStyle = tint
    out.globalCompositeOperation = 'color'
    out.globalAlpha = luminosity
    out.fillRect(0, 0, w, h)
    out.globalCompositeOperation = 'luminosity'
    out.globalAlpha = tintOpacity
    out.fillRect(0, 0, w, h)
    return blurred.toDataURL('image/jpeg', .91)
  })().catch(() => null)
  cache.set(key, result)
  if (cache.size > 8) cache.delete(cache.keys().next().value!)
  void result.then(value => { if (!value && cache?.get(key) === result) cache.delete(key) })
  return result
}

function makeMicaLayer(element: HTMLElement, compositorMotion = false) {
  const owner = element.ownerDocument.defaultView
  let frame: MicaWallpaperFrame | undefined
  let ownedPosition = false
  let active = false
  let localX = 0, localY = 0
  let textureClip: HTMLElement | undefined
  let texture: HTMLImageElement | undefined
  let textureSource: string | undefined
  let textureRevision = 0
  const originalPosition = element.style.position
  const place = () => {
    if (!frame || !element.isConnected) return
    const x = frame.X - localX, y = frame.Y - localY
    if (texture?.naturalWidth && texture.naturalHeight) {
      const motion = 'translate3d(' + x + 'px,' + y + 'px,0) scale(' +
        frame.Width / texture.naturalWidth + ',' + frame.Height / texture.naturalHeight + ')'
      if (texture.style.transform !== motion) texture.style.transform = motion
      return
    }
    const position = x + 'px ' + y + 'px'
    const size = frame.Width + 'px ' + frame.Height + 'px'
    if (element.style.getPropertyValue('--winui-mica-position') !== position)
      element.style.setProperty('--winui-mica-position', position)
    if (element.style.getPropertyValue('--winui-mica-size') !== size)
      element.style.setProperty('--winui-mica-size', size)
  }
  const geometry = () => {
    if (!element.isConnected) return
    const rect = element.getBoundingClientRect()
    localX = rect.left
    localY = rect.top
    place()
  }
  const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(geometry) : undefined
  const prepareTexture = (source: string) => {
    if (!compositorMotion || source === textureSource) return
    textureSource = source
    const revision = ++textureRevision
    const next = element.ownerDocument.createElement('img')
    next.alt = ''
    next.draggable = false
    next.decoding = 'async'
    next.dataset.winuiMicaImageLayer = ''
    next.src = source
    // The CSS backdrop stays intact until the retained texture decodes.
    void next.decode().then(() => {
      if (!active || revision !== textureRevision || !element.isConnected || !next.naturalWidth || !next.naturalHeight) return
      if (!textureClip) {
        textureClip = element.ownerDocument.createElement('span')
        textureClip.dataset.winuiMicaTextureClip = ''
        textureClip.setAttribute('aria-hidden', 'true')
        // Out of flow: never wrap or clip the application's content.
        element.prepend(textureClip)
      }
      next.style.width = next.naturalWidth + 'px'
      next.style.height = next.naturalHeight + 'px'
      texture?.remove()
      texture = next
      textureClip.append(next)
      place()
      element.dataset.winuiMicaComposited = ''
      element.style.removeProperty('--winui-mica-position')
      element.style.removeProperty('--winui-mica-size')
    }).catch(() => {
      if (revision !== textureRevision) return
      texture = undefined
      textureClip?.remove()
      textureClip = undefined
      delete element.dataset.winuiMicaComposited
      place()
    })
  }
  return {
    paint(next: MicaWallpaperFrame, image: string, fallback: string) {
      frame = next
      if (!active) {
        if (owner?.getComputedStyle(element).position === 'static') { element.style.position = 'relative'; ownedPosition = true }
        element.dataset.winuiWallpaperMica = 'true'
        owner?.addEventListener('resize', geometry)
        owner?.addEventListener('scroll', geometry, { capture: true, passive: true })
        observer?.observe(element)
        active = true
      }
      element.style.setProperty('--winui-mica-image', 'url("' + image + '")')
      element.style.setProperty('--winui-mica-fallback', plainColor(fallback))
      geometry()
      prepareTexture(image)
    },
    move(next: MicaWallpaperViewport) {
      if (!active || !frame) return
      frame = { ...frame, ...next }
      place()
    },
    clear() {
      if (!active) return
      active = false; frame = undefined
      ++textureRevision
      textureClip?.remove()
      texture = undefined; textureClip = undefined; textureSource = undefined
      delete element.dataset.winuiMicaComposited
      for (const name of ['image', 'position', 'size', 'fallback']) element.style.removeProperty('--winui-mica-' + name)
      delete element.dataset.winuiWallpaperMica
      owner?.removeEventListener('resize', geometry)
      owner?.removeEventListener('scroll', geometry, true)
      observer?.disconnect()
      if (ownedPosition && element.style.position === 'relative') element.style.position = originalPosition
      ownedPosition = false
    },
  }
}

/** Keep native Mica authoritative when available; otherwise paint the host's wallpaper with the same brush for windows and elements. */
export function createWallpaperMicaHostAdapter(base: SystemBackdropHostAdapter, wallpaper: MicaWallpaperSource): SystemBackdropHostAdapter {
  const layers = new WeakMap<SystemBackdropHostTarget, { element: HTMLElement; layer: ReturnType<typeof makeMicaLayer> }>()
  const latestViewport = new WeakMap<SystemBackdropHostTarget, MicaWallpaperViewport>()
  const wrap = (target: SystemBackdropHostTarget) => {
    const subscribe = target.Subscribe?.bind(target)
    target.Subscribe = listener => {
      const stop = subscribe?.(listener)
      const unwatch = wallpaper.Subscribe?.(target, () => listener({ Type: 'ConfigurationChanged' }))
      const unwatchGeometry = wallpaper.SubscribeGeometry?.(target, geometry => {
        const viewport = resolveMicaWallpaperViewport(geometry)
        if (!viewport) return
        latestViewport.set(target, viewport)
        layers.get(target)?.layer.move(viewport)
      })
      return () => { unwatchGeometry?.(); latestViewport.delete(target); unwatch?.(); stop?.() }
    }
    return target
  }
  const clear = (target: SystemBackdropHostTarget) => {
    layers.get(target)?.layer.clear()
    layers.delete(target)
  }
  return {
    ...base,
    async CreateWindow(options) { return wrap(await base.CreateWindow(options)) },
    AttachWindow: base.AttachWindow ? async (element, options) => wrap(await base.AttachWindow!(element, options)) : undefined,
    ConnectSurface: base.ConnectSurface ? async element => wrap(await base.ConnectSurface!(element)) : undefined,
    async GetCapabilities(target) {
      const caps = await base.GetCapabilities(target)
      if (caps.NativeSystemBackdrop && caps.SupportedMaterials.includes('Mica')) return caps
      return { ...caps, WallpaperMica: true, SupportedMaterials: [...new Set([...caps.SupportedMaterials, 'Mica' as const])], SupportedMicaKinds: ['Base', 'BaseAlt'] }
    },
    async ApplyBackdrop(target, backdrop, policy) {
      const caps = await base.GetCapabilities(target)
      if (!backdrop || backdrop.Type !== 'Mica' || caps.NativeSystemBackdrop && caps.SupportedMaterials.includes('Mica')) {
        clear(target)
        return base.ApplyBackdrop(target, backdrop, policy)
      }
      // Disable any previous native effect when switching from another material.
      await base.ApplyBackdrop(target, null, policy)
      if (!policy.IsInputActive || policy.IsHighContrast || !policy.IsTransparencyEnabled || policy.IsEnergySaverEnabled) { clear(target); return true }
      const element = target.Content
      const frame = positionedWallpaper(await wallpaper.Read(target, policy.Theme))
      if (!frame || !isWallpaper(frame)) { clear(target); return false }
      const image = await composeMicaWallpaper(element.ownerDocument, frame, policy.Theme, backdrop)
      if (!image || target.Content !== element || !element.isConnected) { clear(target); return false }
      let current = layers.get(target)
      if (current?.element !== element) {
        clear(target)
        current = { element, layer: makeMicaLayer(element, wallpaper.CompositorMotion === true) }
        layers.set(target, current)
      }
      const viewport = latestViewport.get(target)
      current.layer.paint(viewport ? { ...frame, ...viewport } : frame, image, policy.FallbackColor ?? systemBackdropFallbackColor(policy.Theme, backdrop))
      return true
    },
  }
}

