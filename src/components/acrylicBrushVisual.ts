import { normalizeStyle, type Directive, type DirectiveBinding, type StyleValue } from 'vue'
import { acrylicNoise } from './acrylicNoise'
import { observeAcrylicPolicy } from './AcrylicBrush'
import { createAcrylicEffectGraph, type AcrylicEffectGraph } from './acrylicEffectGraph'

interface BrushVisual {
  root: HTMLDivElement
  acrylic: HTMLDivElement
  blur: HTMLDivElement
  luminosity: HTMLDivElement
  tint: HTMLDivElement
  noise: HTMLDivElement
  fallback: HTMLDivElement
  timer?: ReturnType<typeof setTimeout>
  fallbackActive: boolean
  position: string
  isolation: string
  hostBackdrop: boolean
  noBackdrop: boolean
  backdropFilter: string
  webkitBackdropFilter: string
  syncViewport: () => void
  graph?: AcrylicEffectGraph
  paint?: string
  styleValues?: readonly (string | undefined)[]
}
const visuals = new WeakMap<HTMLElement, BrushVisual>()
const policyObservers = new WeakMap<HTMLElement, () => void>()

// Mounted/updated directives run interleaved with Vue's DOM writes. Reading
// layout there forces Chromium to recalculate the whole (often still mounting)
// page for every brush. Queue only the layout-dependent work for Vue hosts;
// imperative material-layer callers keep their synchronous contract.
const pendingGeometry = new Map<HTMLElement, BrushVisual>()
let geometryScheduled = false
const needsPosition = (host: HTMLElement) =>
  (!host.style.position || host.style.position === 'static') && getComputedStyle(host).position === 'static'
const readViewport = (host: HTMLElement) => `translate(${host.scrollLeft}px, ${host.scrollTop}px)`
const applyViewport = (root: HTMLDivElement, transform: string) => {
  if (root.style.transform !== transform) root.style.transform = transform
}
const scheduleGeometry = (host: HTMLElement, visual: BrushVisual, deferred: boolean) => {
  if (!deferred) {
    if (needsPosition(host)) host.style.position = 'relative'
    applyViewport(visual.root, readViewport(host))
    return
  }
  pendingGeometry.set(host, visual)
  if (geometryScheduled) return
  geometryScheduled = true
  queueMicrotask(() => {
    geometryScheduled = false
    const pending = [...pendingGeometry].filter(([host, visual]) => visuals.get(host) === visual)
    pendingGeometry.clear()
    // Complete all position reads before applying positions, then all viewport
    // reads before applying scroll translations. The separate phases matter:
    // position establishes the layer's containing box and can change overflow.
    // Microtasks run before the next frame, so the first paint still has the
    // final geometry. No timer/rAF deferral or transient visible unpositioned layer.
    const positions = pending.filter(([host]) => needsPosition(host))
    for (const [host] of positions) host.style.position = 'relative'
    const viewports = pending.map(([host, visual]) => ({ visual, transform: readViewport(host) }))
    for (const { visual, transform } of viewports) applyViewport(visual.root, transform)
  })
}
const acrylicStyleKeys = [
  '--acrylic-tint', '--acrylic-luminosity', '--acrylic-fallback', '--acrylic-noise',
  '--acrylic-noise-opacity', '--acrylic-fallback-opacity', '--acrylic-opaque',
  '--acrylic-brush-opacity', '--acrylic-tint-duration', '--acrylic-fallback-duration'
] as const
const layer = (name: string) => {
  const element = document.createElement('div')
  element.className = `win-acrylic-${name}`
  Object.assign(element.style, { position: 'absolute', inset: '0', pointerEvents: 'none' })
  return element
}
const remove = (host: HTMLElement) => {
  const visual = visuals.get(host)
  if (!visual) return
  pendingGeometry.delete(host)
  clearTimeout(visual.timer)
  host.removeEventListener('scroll', visual.syncViewport)
  visual.graph?.dispose()
  visual.root.remove()
  if (host.style.position === 'relative' && !visual.position) host.style.position = ''
  if (host.style.isolation === 'isolate' || host.style.isolation === 'auto') host.style.isolation = visual.isolation
  if (visual.hostBackdrop) {
    host.style.backdropFilter = visual.backdropFilter
    host.style.setProperty('-webkit-backdrop-filter', visual.webkitBackdropFilter)
  }
  visuals.delete(host)
}

export interface AcrylicMaterialLayer {
  update(input: StyleValue): void
  dispose(): void
}
export interface AcrylicNoiseLayer {
  update(): void
  dispose(): void
}

/** Apply the normal app-content Acrylic sampler to a non-Vue surface. */
export const createAcrylicInAppLayer = (host: HTMLElement, input: StyleValue): AcrylicMaterialLayer => {
  update(host, input, true)
  let disposed = false
  return {
    update(next) { if (!disposed) update(host, next, true) },
    dispose() { if (!disposed) { disposed = true; remove(host) } }
  }
}

/** Apply the in-app Acrylic layers over a native backdrop without another blur pass. */
export const createAcrylicMaterialLayer = (host: HTMLElement, input: StyleValue): AcrylicMaterialLayer => {
  update(host, input, false, true)
  let disposed = false
  return {
    update(input) { if (!disposed) update(host, input, false, true) },
    dispose() { if (!disposed) { disposed = true; remove(host) } }
  }
}

export const mountAcrylicMaterialLayer = (host: HTMLElement, input: StyleValue): (() => void) => {
  const material = createAcrylicMaterialLayer(host, input)
  return () => material.dispose()
}

/** Add only the package-owned noise texture over a native Desktop Acrylic surface. */
export const createAcrylicNoiseLayer = (host: HTMLElement, opacity = .03): AcrylicNoiseLayer => {
  const noiseOpacity = Number.isFinite(opacity) ? Math.max(0, Math.min(1, opacity)) : .03
  const style = {
    '--acrylic-tint': 'transparent',
    '--acrylic-luminosity': 'transparent',
    '--acrylic-noise': `url("${acrylicNoise}")`,
    '--acrylic-noise-opacity': String(noiseOpacity),
    '--acrylic-fallback': 'transparent',
    '--acrylic-fallback-opacity': '0',
    '--acrylic-opaque': '1'
  }
  update(host, style, false, true)
  let disposed = false
  return {
    update() { if (!disposed) update(host, style, false, true) },
    dispose() { if (!disposed) { disposed = true; remove(host) } }
  }
}

export const mountAcrylicNoiseLayer = (host: HTMLElement, opacity = .03): (() => void) => {
  const noise = createAcrylicNoiseLayer(host, opacity)
  return () => noise.dispose()
}

const update = (host: HTMLElement, input: StyleValue, hostBackdrop = false, noBackdrop = false) => {
  const style = normalizeStyle(input) as Record<string, string> | undefined
  updateNormalized(host, style, hostBackdrop, noBackdrop)
}

const updateNormalized = (host: HTMLElement, style: Record<string, string> | undefined, hostBackdrop = false, noBackdrop = false, deferredGeometry = false) => {
  if (!style?.['--acrylic-tint']) { remove(host); return }
  let visual = visuals.get(host)
  if (visual && (visual.hostBackdrop !== hostBackdrop || visual.noBackdrop !== noBackdrop)) {
    remove(host)
    visual = undefined
  }
  const first = !visual
  if (!visual) {
    const root = layer('visual')
    root.setAttribute('aria-hidden', 'true')
    // Absolute Grid children must use auto grid lines: the painted background
    // belongs to the whole padding box, not to the first content-cell origin.
    Object.assign(root.style, { gridArea: 'auto', zIndex: '-1', borderRadius: 'inherit', overflow: 'hidden', isolation: hostBackdrop || noBackdrop ? 'auto' : 'isolate' })
    // A XAML background stays in its host's viewport while the content scrolls.
    const syncViewport = () => applyViewport(root, readViewport(host))
    visual = { root, acrylic: layer('effects'), blur: layer('backdrop'), luminosity: layer('luminosity'), tint: layer('tint'),
      noise: layer('noise'), fallback: layer('fallback'), fallbackActive: false,
      position: host.style.position, isolation: host.style.isolation, hostBackdrop, noBackdrop,
      backdropFilter: host.style.backdropFilter, webkitBackdropFilter: host.style.getPropertyValue('-webkit-backdrop-filter'), syncViewport }
    visual.acrylic.append(visual.blur, visual.luminosity, visual.tint, visual.noise)
    root.append(visual.acrylic, visual.fallback)
    visuals.set(host, visual)
    host.addEventListener('scroll', syncViewport, { passive: true })
  }
  const reattached = visual.root.parentElement !== host
  if (reattached) host.appendChild(visual.root)
  // A no-backdrop material is composed over a blurred ancestor. Isolating
  // this host would hide that ancestor from the luminosity and color blends.
  const isolation = noBackdrop ? 'auto' : 'isolate'
  if (host.style.isolation !== isolation) host.style.isolation = isolation
  // Position is rechecked if Vue or the caller removed/replaced the positioning
  // we previously established. A scroll listener already keeps subsequent
  // viewport translations up to date; ordinary paint updates need no readback.
  if (!deferredGeometry || reattached || !host.style.position || host.style.position === 'static') {
    scheduleGeometry(host, visual, deferredGeometry)
  }
  if (visual.styleValues && acrylicStyleKeys.every((key, index) => style[key] === visual!.styleValues![index])) {
    // A no-backdrop brush can be reparented under a different sampler; its
    // composition relationship must still be checked even if the paint is equal.
    if (noBackdrop) syncVisualColorLayers(host, visual)
    // Vue owns the host style attribute; a patch can clear the sampler's
    // inline filter without changing brush values. Restore it without
    // interrupting an in-flight fallback fade or touching the graph.
    if (hostBackdrop && !noBackdrop && visual.timer === undefined) {
      const filter = style['--acrylic-fallback-opacity'] !== '1' && style['--acrylic-opaque'] !== '1'
        ? visual.graph?.css ?? 'blur(30px)' : 'none'
      if (host.style.backdropFilter !== filter) host.style.backdropFilter = filter
      if (host.style.getPropertyValue('-webkit-backdrop-filter') !== filter) host.style.setProperty('-webkit-backdrop-filter', filter)
    }
    return
  }
  visual.styleValues = acrylicStyleKeys.map(key => style[key])
  visual.paint = acrylicPaintKey(style)
  const fallbackActive = style['--acrylic-fallback-opacity'] === '1'
  const opaque = style['--acrylic-opaque'] === '1'
  const tintDuration = style['--acrylic-tint-duration'] ?? '500ms'
  const fallbackDuration = style['--acrylic-fallback-duration'] ?? '167ms'
  const colorTransition = first ? 'none' : `background-color ${tintDuration} linear`
  if (!opaque && !noBackdrop && !fallbackActive) {
    visual.graph ??= createAcrylicEffectGraph(visual.root)
    visual.graph?.update(style, first ? 'none' : `flood-color ${tintDuration} linear`)
  }
  syncVisualColorLayers(host, visual, !!visual.graph && !opaque)
  visual.root.style.opacity = style['--acrylic-brush-opacity'] ?? '1'
  visual.acrylic.style.transition = first ? 'none' : `opacity ${fallbackDuration} cubic-bezier(.5, 0, 0, .9)`
  visual.acrylic.style.opacity = fallbackActive ? '0' : '1'
  visual.luminosity.style.mixBlendMode = 'luminosity'
  visual.luminosity.style.transition = colorTransition
  visual.luminosity.style.backgroundColor = style['--acrylic-luminosity']!
  visual.tint.style.mixBlendMode = opaque ? 'normal' : 'color'
  visual.tint.style.transition = colorTransition
  visual.tint.style.backgroundColor = style['--acrylic-tint']!
  visual.noise.style.backgroundImage = style['--acrylic-noise'] ?? 'none'
  visual.noise.style.backgroundRepeat = 'repeat'
  visual.noise.style.backgroundSize = '256px 256px'
  visual.noise.style.opacity = style['--acrylic-noise-opacity'] ?? '.02'
  visual.fallback.style.transition = first ? 'none'
    : `opacity ${fallbackDuration} cubic-bezier(.5, 0, 0, .9), background-color ${tintDuration} linear`
  visual.fallback.style.backgroundColor = style['--acrylic-fallback']!
  visual.fallback.style.opacity = fallbackActive ? '1' : '0'
  const setBlur = (enabled: boolean) => {
    if (visual!.noBackdrop) return
    // A clipped pane is a backdrop root. Sample on that host so the material
    // can see behind it, then blend the brush layers over the blurred surface.
    const sampler = visual!.hostBackdrop ? host : visual!.root
    sampler.style.backdropFilter = enabled && !opaque ? visual!.graph?.css ?? 'blur(30px)' : 'none'
    sampler.style.setProperty('-webkit-backdrop-filter', enabled && !opaque ? visual!.graph?.css ?? 'blur(30px)' : 'none')
  }
  if (!fallbackActive) { clearTimeout(visual.timer); visual.timer = undefined; setBlur(true) }
  else if (first || visual.fallbackActive) { if (visual.timer === undefined) setBlur(false) }
  else visual.timer = setTimeout(() => { setBlur(false); visual.timer = undefined }, Number.parseFloat(fallbackDuration))
  visual.fallbackActive = fallbackActive
}

// Composition effects occupy their own paint layer. Brush opacity and
// cross-fades never change the host's content, layout, or hit-testing region.
// Browsers without CSS image cross-fade use a real clipped image layer so
// opacity never affects the child content or hit-testing. CSS-capable hosts
// keep the native background image path and do not allocate this layer.
type ImageLayer = {layer:HTMLSpanElement; image:HTMLImageElement; position:string; isolation:string; positioned:boolean; scroll:()=>void; observer?:ResizeObserver; transform?:string; relative?:string; measure:()=>void}
const imageLayers=new WeakMap<HTMLElement,ImageLayer>()
function removeImageLayer(host:HTMLElement){
  const entry=imageLayers.get(host);if(!entry)return
  host.removeEventListener('scroll',entry.scroll)
  entry.observer?.disconnect()
  entry.layer.remove()
  if(entry.positioned&&host.style.position==='relative')host.style.position=entry.position
  if(host.style.isolation==='isolate')host.style.isolation=entry.isolation
  imageLayers.delete(host)
}
function syncImageLayer(host:HTMLElement,style:Record<string,string>){
  const uri=style['--win-image-brush-uri'];if(!uri){removeImageLayer(host);return}
  let entry=imageLayers.get(host)
  if(!entry){
    const layer=document.createElement('span'),image=document.createElement('img')
    layer.className='win-image-brush-layer';layer.setAttribute('aria-hidden','true')
    Object.assign(layer.style,{position:'absolute',inset:'0',overflow:'hidden',borderRadius:'inherit',zIndex:'-1',pointerEvents:'none'})
    image.alt='';image.draggable=false
    Object.assign(image.style,{width:'100%',height:'100%',display:'block',pointerEvents:'none'})
    layer.append(image)
    const positioned=getComputedStyle(host).position==='static'
    const scroll=()=>{layer.style.transform=`translate(${host.scrollLeft}px,${host.scrollTop}px)`}
    const measure=()=>{
      if(!entry)return
      const {transform,relative}=entry
      if(!transform&&!relative){image.style.transform='';return}
      const w=layer.clientWidth,h=layer.clientHeight
      if(!w||!h)return
      const base=new DOMMatrix().scale(w,h)
      image.style.transform=new DOMMatrix(transform||undefined).multiply(base).multiply(new DOMMatrix(relative||undefined)).multiply(base.inverse()).toString()
    }
    image.style.transformOrigin='0 0'
    entry={layer,image,position:host.style.position,isolation:host.style.isolation,positioned,scroll,measure}
    if(typeof ResizeObserver!=='undefined'){entry.observer=new ResizeObserver(measure);entry.observer.observe(layer)}
    if(positioned)host.style.position='relative';host.style.isolation='isolate'
    host.insertBefore(layer,host.firstChild);host.addEventListener('scroll',scroll,{passive:true});scroll()
    imageLayers.set(host,entry)
  }
  if(entry.image.getAttribute('src')!==uri)entry.image.src=uri
  entry.layer.style.opacity=style['--win-image-brush-opacity']??'1'
  entry.image.style.objectFit=style['--win-image-brush-fit']??'fill'
  entry.image.style.objectPosition=style['--win-image-brush-position']??'center'
  entry.transform=style['--win-image-brush-transform'];entry.relative=style['--win-image-brush-relative-transform'];entry.measure()
}
const syncDirective = (host: HTMLElement, binding: DirectiveBinding<StyleValue>) => {
  const style = normalizeStyle(binding.value) as Record<string, string> | undefined
  // The directive is attached to ordinary solid/gradient-brush controls too.
  // Those controls do not own material layers and require no update at all.
  if (!style?.['--acrylic-tint'] && !style?.['--win-image-brush-uri'] && !visuals.has(host) && !imageLayers.has(host) && !policyObservers.has(host)) return
  if (!style?.['--win-image-brush-uri']) removeImageLayer(host)
  if (style?.['--acrylic-tint']) {
    if (!policyObservers.has(host)) policyObservers.set(host, observeAcrylicPolicy())
  } else { policyObservers.get(host)?.(); policyObservers.delete(host) }
  updateNormalized(host, style, !!binding.modifiers['host-backdrop'], !!binding.modifiers['no-backdrop'], true)
  if(style?.['--win-image-brush-uri'])syncImageLayer(host,style)
}
export const vAcrylicBrush: Directive<HTMLElement, StyleValue> = {
  mounted: syncDirective,
  updated: syncDirective,
  beforeUnmount(host) { policyObservers.get(host)?.(); policyObservers.delete(host); removeImageLayer(host); remove(host) }
}

interface BackdropSampler {
  backdropFilter: string
  webkitBackdropFilter: string
  fallbackActive: boolean
  timer?: ReturnType<typeof setTimeout>
  graph?: AcrylicEffectGraph
  paint?: string
}
const samplers = new WeakMap<HTMLElement, BackdropSampler>()
const acrylicPaintKey = (style: Record<string, string>) =>
  ['--acrylic-tint', '--acrylic-luminosity', '--acrylic-fallback'].map(key => style[key]).join('|')
const syncVisualColorLayers = (host: HTMLElement, visual: BrushVisual, directGraph = false) => {
  let precomposed = false
  if (visual.noBackdrop && visual.paint) {
    for (let ancestor = host.parentElement; ancestor; ancestor = ancestor.parentElement) {
      const sampler = samplers.get(ancestor)
      if (!sampler) continue
      precomposed = !!sampler.graph && sampler.paint === visual.paint
      break
    }
  }
  const visibility = directGraph || precomposed ? 'hidden' : ''
  visual.luminosity.style.visibility = visibility
  visual.tint.style.visibility = visibility
}
const refreshSamplerChildren = (host: HTMLElement) => {
  for (const layer of host.querySelectorAll<HTMLElement>('.win-acrylic-visual')) {
    const parent = layer.parentElement
    const child = parent ? visuals.get(parent) : undefined
    if (parent && child?.noBackdrop) syncVisualColorLayers(parent, child)
  }
}
const removeBackdrop = (host: HTMLElement) => {
  const sampler = samplers.get(host)
  if (!sampler) return
  clearTimeout(sampler.timer)
  host.style.backdropFilter = sampler.backdropFilter
  host.style.setProperty('-webkit-backdrop-filter', sampler.webkitBackdropFilter)
  sampler.graph?.dispose()
  samplers.delete(host)
  refreshSamplerChildren(host)
}
const updateBackdrop = (host: HTMLElement, input: StyleValue) => {
  const styles = (Array.isArray(input) ? input : [input]).map(style => normalizeStyle(style) as Record<string, string> | undefined)
  const brushes = styles.filter(style => style?.['--acrylic-tint'])
  if (!brushes.length) { removeBackdrop(host); return }
  let sampler = samplers.get(host)
  const first = !sampler
  if (!sampler) {
    sampler = { backdropFilter: host.style.backdropFilter, webkitBackdropFilter: host.style.getPropertyValue('-webkit-backdrop-filter'), fallbackActive: false }
    samplers.set(host, sampler)
  }
  const active = brushes.some(style => style!['--acrylic-fallback-opacity'] !== '1' && style!['--acrylic-opaque'] !== '1')
  // With one translucent material, compose it on the sampler itself. If a
  // caller explicitly stacks two brushes, keep their individual paint layers.
  const material = brushes.length === 1 && active ? brushes[0] : undefined
  if (material) {
    sampler.graph ??= createAcrylicEffectGraph(host)
    sampler.paint = acrylicPaintKey(material)
    sampler.graph?.update(material, first ? 'none' : `flood-color ${material['--acrylic-tint-duration'] ?? '500ms'} linear`)
  } else if (active) {
    sampler.graph?.dispose()
    sampler.graph = undefined
    sampler.paint = undefined
  }
  const setBlur = () => {
    const filter = active ? sampler!.graph?.css ?? 'blur(30px)' : 'none'
    host.style.backdropFilter = filter
    host.style.setProperty('-webkit-backdrop-filter', filter)
    if (!active) {
      sampler!.graph?.dispose()
      sampler!.graph = undefined
      sampler!.paint = undefined
    }
    refreshSamplerChildren(host)
  }
  if (active) { clearTimeout(sampler.timer); sampler.timer = undefined; setBlur() }
  else if (first || sampler.fallbackActive) { if (sampler.timer === undefined) setBlur() }
  else sampler.timer = setTimeout(() => { setBlur(); sampler!.timer = undefined }, Math.max(...brushes.map(style => Number.parseFloat(style!['--acrylic-fallback-duration'] ?? '167ms'))))
  sampler.fallbackActive = !active
}

// Opacity and clip-path make a popup animation host a CSS backdrop root. Its
// material children cannot sample the page through that boundary. Sample on
// the host, then compose the official brush layers with no-backdrop children.
export const vAcrylicBackdrop: Directive<HTMLElement, StyleValue> = {
  mounted: (host, binding) => updateBackdrop(host, binding.value),
  updated: (host, binding) => updateBackdrop(host, binding.value),
  beforeUnmount: removeBackdrop
}
