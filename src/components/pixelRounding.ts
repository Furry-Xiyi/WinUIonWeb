import type { ObjectDirective } from 'vue'

type Axis = 'x' | 'y' | 'cell'
type LiveWindow = NonNullable<Document['defaultView']>
const properties = [
  '--win-pixel-offset', '--win-pixel-size',
  '--win-pixel-inline-offset', '--win-pixel-block-offset', '--win-pixel-stroke',
] as const

/** A strip's painted edges, in CSS pixels, without changing its layout box. */
export function snapPixelStrip(start: number, length: number, ratio: number) {
  if (!Number.isFinite(ratio) || ratio <= 0 || !Number.isFinite(start) || !(length > 0) || !Number.isFinite(length)) {
    return { offset: 0, size: length }
  }
  const pixels = Math.max(1, Math.round(length * ratio))
  const center = (start + length / 2) * ratio
  return { offset: Math.round(center - pixels / 2) / ratio - start, size: pixels / ratio }
}

export function pixelRoundingEnabled(value: unknown): boolean {
  return value !== false && String(value).toLowerCase() !== 'false'
}

function clear(element: HTMLElement) {
  for (const property of properties) element.style.removeProperty(property)
}

const coordinators = new WeakMap<LiveWindow, PixelCoordinator>()
type PixelCoordinator = ReturnType<typeof createCoordinator>
function createCoordinator(view: LiveWindow) {
  const targets = new Map<HTMLElement, Axis>()
  const observed = new Map<Element, number>()
  const parents = new WeakMap<HTMLElement, Element>()
  let frame = 0
  let density: MediaQueryList | undefined
  const observe = (element: Element) => {
    const count = observed.get(element) ?? 0
    if (!count) sizes?.observe(element)
    observed.set(element, count + 1)
  }
  const unobserve = (element: Element) => {
    const count = observed.get(element) ?? 0
    if (count > 1) observed.set(element, count - 1)
    else { observed.delete(element); sizes?.unobserve(element) }
  }
  const px = (number: number) => `${number}px`
  function paint() {
    frame = 0
    const ratio = view.devicePixelRatio || 1
    const measures: Array<[HTMLElement, Array<[typeof properties[number], string]>]> = []
    for (const [element, axis] of targets) {
      const rect = element.getBoundingClientRect()
      if (!rect.width || !rect.height || rect.bottom < 0 || rect.top > view.innerHeight ||
          rect.right < 0 || rect.left > view.innerWidth) continue
      if (axis === 'cell') {
        const rtl = view.getComputedStyle(element).direction === 'rtl'
        const width = Math.max(1, Math.round(ratio)) / ratio
        const edge = (value: number) => Math.round(value * ratio) / ratio
        const inline = (rtl ? edge(rect.left) : edge(rect.right) - width) - rect.left
        const block = edge(rect.bottom) - width - rect.top
        measures.push([element, [[properties[2], px(inline)], [properties[3], px(block)], [properties[4], px(width)]]])
      } else {
        const { offset, size } = axis === 'x'
          ? snapPixelStrip(rect.left, rect.width, ratio)
          : snapPixelStrip(rect.top, rect.height, ratio)
        measures.push([element, [[properties[0], px(offset)], [properties[1], px(size)]]])
      }
    }
    // Read measured edges before writing any styles; only paint is adjusted.
    for (const [element, values] of measures) {
      for (const [name, value] of values) {
        if (element.style.getPropertyValue(name) !== value) element.style.setProperty(name, value)
      }
    }
  }
  function schedule() { if (!frame) frame = view.requestAnimationFrame(paint) }
  function watchDensity() {
    density?.removeEventListener('change', watchDensity)
    density = view.matchMedia(`(resolution: ${view.devicePixelRatio || 1}dppx)`)
    density.addEventListener('change', watchDensity)
    schedule()
  }
  const sizes = typeof view.ResizeObserver === 'function' ? new view.ResizeObserver(schedule) : undefined
  return {
    set(element: HTMLElement, axis: Axis) {
      if (!targets.size) {
        view.addEventListener('resize', schedule)
        view.addEventListener('scroll', schedule, { capture: true, passive: true })
        watchDensity()
      }
      if (!targets.has(element)) observe(element)
      const oldParent = parents.get(element)
      const parent = element.parentElement
      if (parent !== oldParent) {
        if (oldParent) unobserve(oldParent)
        if (parent) { parents.set(element, parent); observe(parent) }
        else parents.delete(element)
      }
      if (targets.has(element) && targets.get(element) !== axis) clear(element)
      targets.set(element, axis)
      schedule()
    },
    remove(element: HTMLElement) {
      if (!targets.delete(element)) return
      clear(element)
      unobserve(element)
      const parent = parents.get(element)
      if (parent) { unobserve(parent); parents.delete(element) }
      if (!targets.size) {
        view.removeEventListener('resize', schedule)
        view.removeEventListener('scroll', schedule, true)
        density?.removeEventListener('change', watchDensity)
        density = undefined
        if (frame) view.cancelAnimationFrame(frame)
        frame = 0
      }
    },
  }
}
function bind(element: HTMLElement, axis: Axis | false) {
  const view = element.ownerDocument.defaultView
  if (!view) return
  let coordinator = coordinators.get(view)
  if (!axis) { coordinator?.remove(element); return }
  if (!coordinator) {
    coordinator = createCoordinator(view)
    coordinators.set(view, coordinator)
  }
  coordinator.set(element, axis)
}

export const vPixelSnap: ObjectDirective<HTMLElement, Axis | false> = {
  mounted: (element, { value }) => bind(element, value),
  updated: (element, { value }) => bind(element, value),
  beforeUnmount: element => bind(element, false),
}
