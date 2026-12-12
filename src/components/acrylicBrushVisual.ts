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
}
const visuals = new WeakMap<HTMLElement, BrushVisual>()
const policyObservers = new WeakMap<HTMLElement, () => void>()
const layer = (name: string) => {
  const element = document.createElement('div')
  element.className = `win-acrylic-${name}`
  Object.assign(element.style, { position: 'absolute', inset: '0', pointerEvents: 'none' })
  return element
}
const remove = (host: HTMLElement) => {
  const visual = visuals.get(host)
  if (!visual) return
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
    const syncViewport = () => { root.style.transform = `translate(${host.scrollLeft}px, ${host.scrollTop}px)` }
    visual = { root, acrylic: layer('effects'), blur: layer('backdrop'), luminosity: layer('luminosity'), tint: layer('tint'),
      noise: layer('noise'), fallback: layer('fallback'), fallbackActive: false,
      position: host.style.position, isolation: host.style.isolation, hostBackdrop, noBackdrop,
      backdropFilter: host.style.backdropFilter, webkitBackdropFilter: host.style.getPropertyValue('-webkit-backdrop-filter'), syncViewport }
    visual.acrylic.append(visual.blur, visual.luminosity, visual.tint, visual.noise)
    root.append(visual.acrylic, visual.fallback)
    visuals.set(host, visual)
    host.addEventListener('scroll', syncViewport, { passive: true })
  }
  if (visual.root.parentElement !== host) host.appendChild(visual.root)
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative'
  // A no-backdrop material is composed over a blurred ancestor. Isolating
  // this host would hide that ancestor from the luminosity and color blends.
  host.style.isolation = noBackdrop ? 'auto' : 'isolate'
  visual.syncViewport()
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
const syncDirective = (host: HTMLElement, binding: DirectiveBinding<StyleValue>) => {
  const style = normalizeStyle(binding.value) as Record<string, string> | undefined
  if (style?.['--acrylic-tint']) {
    if (!policyObservers.has(host)) policyObservers.set(host, observeAcrylicPolicy())
  } else { policyObservers.get(host)?.(); policyObservers.delete(host) }
  update(host, binding.value, !!binding.modifiers['host-backdrop'], !!binding.modifiers['no-backdrop'])
}
export const vAcrylicBrush: Directive<HTMLElement, StyleValue> = {
  mounted: syncDirective,
  updated: syncDirective,
  beforeUnmount(host) { policyObservers.get(host)?.(); policyObservers.delete(host); remove(host) }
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
