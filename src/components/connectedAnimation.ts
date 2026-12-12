/**
 * Browser counterpart to WinUI ConnectedAnimationService. It animates a real
 * destination element between measured client rectangles using WAAPI; no WinRT
 * compositor or native connected-animation service is required.
 */
const DEFAULT_DURATION = 300
const DIRECT_DURATION = 200 // Native 200 * 10,000 ticks; the upstream comment still says 150 ms.
const DEFAULT_BEZIER = [0.8, 0, 0.2, 1] as const
const DIRECT_BEZIER = [0.1, 0.9, 0.2, 1] as const
const DIP_IN = [0.35, 0, 0.55, 1] as const
const DIP_OUT = [0.45, 0, 0.55, 1] as const
const DIP_PEAK = 0.66

const SNAPSHOT_STYLE = [
  'display','position','box-sizing','left','top','right','bottom','width','height','max-width','max-height',
  'margin','padding','border','border-radius','outline','overflow','opacity','box-shadow','background','background-size',
  'grid-template-columns','grid-template-rows','grid-area','gap','align-items','justify-items','align-self','justify-self',
  'flex-direction','flex-wrap','flex','justify-content','color','font','line-height','letter-spacing','white-space','text-align',
  'text-overflow','object-fit','object-position','transform','transform-origin','filter','backdrop-filter',
]
function snapshot(element: Element, rect: DOMRect): HTMLElement | null {
  const view = element.ownerDocument.defaultView
  if (!view || !(element instanceof view.HTMLElement)) return null
  const copy = element.cloneNode(true) as HTMLElement
  const from = [element, ...element.querySelectorAll<HTMLElement>('*')]
  const to = [copy, ...copy.querySelectorAll<HTMLElement>('*')]
  for (const [index, node] of from.entries()) {
    const clone = to[index]
    if (!clone?.style) continue
    const computed = view.getComputedStyle(node)
    // Reparenting leaves the control's theme/style scope. Keep only the
    // computed layout and paint properties, never event handlers or form state.
    clone.removeAttribute('id')
    clone.removeAttribute('tabindex')
    clone.removeAttribute('data-connected-transfer-hidden')
    clone.removeAttribute('data-connected-staging')
    for (const attribute of [...clone.attributes]) if (/^on/i.test(attribute.name)) clone.removeAttribute(attribute.name)
    for (const name of SNAPSHOT_STYLE) {
      const value = computed.getPropertyValue(name)
      if (value) clone.style.setProperty(name, value)
    }
    if (node instanceof view.HTMLImageElement && clone instanceof view.HTMLImageElement) {
      clone.removeAttribute('srcset')
      clone.removeAttribute('sizes')
      if (node.currentSrc) clone.src = node.currentSrc
    }
    if (node instanceof view.HTMLCanvasElement && clone instanceof view.HTMLCanvasElement) {
      try { clone.getContext('2d')?.drawImage(node,0,0) } catch { /* non-snapshotable canvas */ }
    }
  }
  Object.assign(copy.style, {
    position:'absolute', inset:'0 auto auto 0', width:rect.width+'px', height:rect.height+'px',
    minWidth:'0', minHeight:'0', maxWidth:'none', maxHeight:'none',
    boxSizing:'border-box', margin:'0', transform:'none', transformOrigin:'top left', pointerEvents:'none',
  })
  return copy
}
function placeSnapshotLayer(layer: HTMLElement, rect: DOMRect) {
  Object.assign(layer.style, { left:rect.left+'px', top:rect.top+'px', width:rect.width+'px', height:rect.height+'px' })
}

const liveVisualHolds = new WeakMap<Element, number>()

function hideLiveVisual(element: Element) {
  liveVisualHolds.set(element, (liveVisualHolds.get(element) ?? 0) + 1)
  element.setAttribute('data-connected-transfer-hidden', '')
  return () => {
    const remaining = (liveVisualHolds.get(element) ?? 1) - 1
    if (remaining > 0) liveVisualHolds.set(element, remaining)
    else {
      liveVisualHolds.delete(element)
      element.removeAttribute('data-connected-transfer-hidden')
    }
  }
}

type Spline = readonly [number, number, number, number]
const cubic = (t: number, a: number, b: number) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t * t * b + t ** 3
function splineAt(time: number, [x1, y1, x2, y2]: Spline) {
  if (time <= 0 || time >= 1) return time
  let low = 0, high = 1
  for (let i = 0; i < 18; i++) {
    const mid = (low + high) / 2
    if (cubic(mid, x1, x2) < time) low = mid
    else high = mid
  }
  return cubic((low + high) / 2, y1, y2)
}

// ConnectedAnimationService.cpp and GravityConnectedAnimationConfiguration_partial.cpp.
// Sample the separate native travel/effect curves into one browser transform track.
function gravityFrames(dx: number, dy: number, sx: number, sy: number, fade = false): Keyframe[] {
  const scaleChanges = Math.abs(sx - 1) > 1e-4 || Math.abs(sy - 1) > 1e-4
  const times = Array.from(new Set([...Array.from({length:61}, (_, index) => index / 60), DIP_PEAK])).sort((a,b)=>a-b)
  return times.map(offset => {
    const travel = splineAt(offset, DEFAULT_BEZIER)
    const dip = offset < DIP_PEAK ? splineAt(offset / DIP_PEAK, DIP_IN) : 1 - splineAt((offset - DIP_PEAK) / (1 - DIP_PEAK), DIP_OUT)
    const scale = scaleChanges ? 1 : 1 + .1 * dip
    const sxAt = (sx + (1 - sx) * travel) * scale
    const syAt = (sy + (1 - sy) * travel) * scale
    return {
      offset, transformOrigin:'top left',
      transform: 'translate3d(' + dx * (1 - travel) + 'px,' + (dy * (1 - travel) + 80 * dip) + 'px,' + 32 * dip + 'px) scale(' + sxAt + ',' + syAt + ')',
      ...(fade ? { opacity:travel } : {}),
    }
  })
}

abstract class ConnectedAnimationConfiguration {
  abstract readonly kind: 'Gravity' | 'Direct' | 'Basic'
}
export class GravityConnectedAnimationConfiguration extends ConnectedAnimationConfiguration { readonly kind = 'Gravity' as const }
export class DirectConnectedAnimationConfiguration extends ConnectedAnimationConfiguration { readonly kind = 'Direct' as const }
export class BasicConnectedAnimationConfiguration extends ConnectedAnimationConfiguration { readonly kind = 'Basic' as const }

export class ConnectedAnimation {
  Configuration: ConnectedAnimationConfiguration = new GravityConnectedAnimationConfiguration()
  private used = false
  private animation?: Animation
  private companions: Animation[] = []
  private layer?: HTMLElement
  private sourceImage?: HTMLElement
  private copies: Animation[] = []
  private showSource?: () => void
  private showDestination?: () => void
  private stopTracking?: () => void
  private readonly source: DOMRect
  private readonly sourceDocument: Document
  constructor(sourceElement: Element, private readonly preparedAt: number) {
    this.source = sourceElement.getBoundingClientRect()
    this.sourceDocument = sourceElement.ownerDocument
    const view = this.sourceDocument.defaultView
    if (!view || this.source.width <= 0 || this.source.height <= 0 ||
        view.matchMedia('(prefers-reduced-motion: reduce)').matches || !view.HTMLElement) return
    const sourceImage = snapshot(sourceElement,this.source)
    if (!sourceImage) return
    const layer = this.sourceDocument.createElement('div')
    layer.dataset.connectedSnapshot = 'prepared'
    layer.inert = true
    layer.setAttribute('aria-hidden','true')
    Object.assign(layer.style, {
      position:'fixed', transformOrigin:'top left', isolation:'isolate', zIndex:'2147483000',
      pointerEvents:'none', overflow:'visible',
    })
    placeSnapshotLayer(layer,this.source)
    layer.append(sourceImage)
    this.sourceDocument.body.append(layer)
    this.layer = layer
    this.sourceImage = sourceImage
    this.showSource = hideLiveVisual(sourceElement)
  }
  private releaseVisual() {
    this.stopTracking?.()
    this.stopTracking = undefined
    this.showDestination?.()
    this.showDestination = undefined
    this.showSource?.()
    this.showSource = undefined
    this.layer?.remove()
    this.layer = undefined
    this.sourceImage = undefined
  }
  Cancel() {
    this.used = true
    this.animation?.cancel()
    this.companions.forEach(animation => animation.cancel())
    this.copies.forEach(animation => animation.cancel())
    this.releaseVisual()
  }
  TryStart(destination: Element, coordinatedElements: readonly Element[] = []) {
    if (this.used) return false
    this.used = true
    const view = destination.ownerDocument.defaultView
    if (!view || this.sourceDocument !== destination.ownerDocument || !destination.isConnected ||
        view.performance.now() - this.preparedAt > 3000 ||
        view.matchMedia('(prefers-reduced-motion: reduce)').matches || typeof destination.animate !== 'function') { this.releaseVisual(); return false }
    const target = destination.getBoundingClientRect()
    const from = this.source
    if (from.width <= 0 || from.height <= 0 || target.width <= 0 || target.height <= 0) { this.releaseVisual(); return false }

    const dx = from.left - target.left, dy = from.top - target.top
    const scaleX = from.width / target.width, scaleY = from.height / target.height
    const kind = this.Configuration.kind
    const duration = kind === 'Direct' ? DIRECT_DURATION : DEFAULT_DURATION
    const spline = kind === 'Direct' ? DIRECT_BEZIER : DEFAULT_BEZIER
    const easing = kind === 'Gravity' ? 'linear' : 'cubic-bezier(' + spline.join(',') + ')'
    const frames = (x: number, y: number, sx: number, sy: number, fade = false): Keyframe[] => kind === 'Gravity'
      ? gravityFrames(x, y, sx, sy, fade)
      : [
        { transformOrigin:'top left', transform:'translate(' + x + 'px,' + y + 'px) scale(' + sx + ',' + sy + ')', ...(fade ? { opacity:0 } : {}) },
        { transformOrigin:'top left', transform:'translate(0,0) scale(1,1)', ...(fade ? { opacity:1 } : {}) },
      ]
    const options: KeyframeAnimationOptions = { duration, easing }
    const destinationImage = this.layer && snapshot(destination,target)
    if (destinationImage && this.layer && this.sourceImage && destination instanceof view.HTMLElement) {
      const layer = this.layer
      layer.dataset.connectedSnapshot = 'running'
      placeSnapshotLayer(layer,target)
      this.sourceImage.style.transform = 'scale(' + 1 / scaleX + ',' + 1 / scaleY + ')'
      destinationImage.style.opacity = '0'
      layer.append(destinationImage)
      // Vue can reapply inline Image opacity while it measures a decoded bitmap.
      this.showDestination = hideLiveVisual(destination)
      this.animation = layer.animate(frames(dx,dy,scaleX,scaleY), { ...options, fill:'both' })
      const crossfade = { duration, easing:'cubic-bezier(' + spline.join(',') + ')', fill:'both' as const }
      this.copies = [
        this.sourceImage.animate([{opacity:1},{opacity:0}],crossfade),
        destinationImage.animate([{opacity:0},{opacity:1}],crossfade),
      ]

      const movement = this.animation.effect as KeyframeEffect
      const targetFade = this.copies[1].effect as KeyframeEffect
      const sourceCopy = this.sourceImage
      let targetCopy = destinationImage
      let previous = target
      let frame = 0
      const track = () => {
        if (!destination.isConnected) { this.Cancel(); return }
        const current = destination.getBoundingClientRect()
        if (current.width <= 0 || current.height <= 0) { this.Cancel(); return }
        const resized = Math.abs(current.width - previous.width) > .25 ||
          Math.abs(current.height - previous.height) > .25
        const moved = Math.abs(current.left - previous.left) > .25 ||
          Math.abs(current.top - previous.top) > .25
        if (moved || resized) {
          const sx = from.width / current.width
          const sy = from.height / current.height
          placeSnapshotLayer(layer,current)
          sourceCopy.style.transform = 'scale(' + 1 / sx + ',' + 1 / sy + ')'
          movement.setKeyframes(frames(from.left-current.left,from.top-current.top,sx,sy))
          if (resized) {
            const updated = snapshot(destination,current)
            if (updated) {
              updated.style.opacity = '0'
              targetCopy.replaceWith(updated)
              targetFade.target = updated
              targetCopy = updated
            }
          }
          previous = current
        }
        frame = view.requestAnimationFrame(track)
      }
      frame = view.requestAnimationFrame(track)
      this.stopTracking = () => view.cancelAnimationFrame(frame)
      this.animation.finished.then(() => this.releaseVisual(), () => this.releaseVisual())
    } else {
      this.releaseVisual()
      this.animation = destination.animate(frames(dx,dy,scaleX,scaleY), options)
    }
    this.companions = coordinatedElements.filter(element => element !== destination && element.isConnected).map(element => {
      const rect = element.getBoundingClientRect()
      // Like native connected animation, keep the companion's spatial
      // relationship to the shared element from source to destination.
      const x = dx + (rect.left - target.left) * (scaleX - 1)
      const y = dy + (rect.top - target.top) * (scaleY - 1)
      return element.animate(frames(x,y,scaleX,scaleY,true), { ...options, fill:'backwards' })
    })
    return true
  }
}

export class ConnectedAnimationService {
  private static readonly services = new WeakMap<Document, ConnectedAnimationService>()
  private readonly pending = new Map<string, ConnectedAnimation>()
  static GetForCurrentView(view: Document = document) {
    let service = this.services.get(view)
    if (!service) this.services.set(view, service = new ConnectedAnimationService())
    return service
  }
  PrepareToAnimate(key: string, source: Element) {
    const now = source.ownerDocument.defaultView?.performance.now() ?? 0
    this.pending.get(key)?.Cancel()
    const animation = new ConnectedAnimation(source, now)
    this.pending.set(key, animation)
    source.ownerDocument.defaultView?.setTimeout(() => {
      if (this.pending.get(key) === animation) { animation.Cancel(); this.pending.delete(key) }
    }, 3000)
    return animation
  }
  GetAnimation(key: string) {
    const animation = this.pending.get(key)
    this.pending.delete(key)
    return animation ?? null
  }
}
