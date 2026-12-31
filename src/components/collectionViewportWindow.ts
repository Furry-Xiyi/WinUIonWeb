import { onBeforeUnmount, onMounted, shallowRef, shallowReactive, watch, type Ref } from 'vue'

/** Observe the owning native viewport, not the page. No reactive update for
 * scrolling within the same realization band. */
export function useCollectionViewport(root: Ref<HTMLElement | undefined | null>, panel: Ref<HTMLElement | undefined | null>) {
  const viewport = shallowRef<HTMLElement | null>(null)
  const metrics = shallowRef(shallowReactive({ width: 0, height: 0, start: 0 }))
  let observer: ResizeObserver | undefined
  let frame = 0
  let panelOffset = 0
  const onScroll = () => {
    const v = viewport.value; if (!v) return
    const start = v.scrollTop - panelOffset
    if (Math.abs(metrics.value.start - start) > .1) metrics.value.start = start
  }
  const read = () => {
    const v = viewport.value
    const p = panel.value
    if (!v || !p) return
    const current = { width: p.clientWidth, height: v.clientHeight, start: v.getBoundingClientRect().top - p.getBoundingClientRect().top }
    panelOffset = v.scrollTop - current.start
    const old = metrics.value
    if (old.width !== current.width) old.width = current.width
    if (old.height !== current.height) old.height = current.height
    if (Math.abs(old.start - current.start) > 0.1) old.start = current.start
  }
  const queue = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; read() }) }
  const connect = () => {
    observer?.disconnect()
    viewport.value?.removeEventListener('scroll', onScroll)
    viewport.value = root.value?.querySelector<HTMLElement>('.win-scroll-viewer-viewport') ?? null
    viewport.value?.addEventListener('scroll', onScroll, { passive: true })
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(queue)
      if (viewport.value) observer.observe(viewport.value)
      if (panel.value) {
        observer.observe(panel.value)
        if (panel.value.parentElement) observer.observe(panel.value.parentElement)
        if (panel.value.previousElementSibling) observer.observe(panel.value.previousElementSibling)
      }
    }
    read()
  }
  onMounted(connect)
  watch(panel, connect, { flush: 'post' })
  onBeforeUnmount(() => {
    observer?.disconnect()
    viewport.value?.removeEventListener('scroll', onScroll)
    if (frame) cancelAnimationFrame(frame)
  })
  const reveal = (start: number, end: number) => {
    const v = viewport.value, p = panel.value
    if (!v || !p) return
    // The panel may follow a header. Translate panel coordinates to viewport
    // scroll coordinates rather than scrolling an enclosing page.
    const visible = v.scrollTop - panelOffset
    if (start < visible) v.scrollTop += start - visible
    else if (end > visible + v.clientHeight) v.scrollTop += end - visible - v.clientHeight
    read()
  }
  return { metrics, viewport, read, reveal }
}

export const pixels = (value: unknown): number => {
  if (typeof value === 'number') return value
  const str = String(value ?? '').trim()
  return /^\d+(?:\.\d+)?(?:px)?$/.test(str) ? Number.parseFloat(str) : NaN
}

/** Overscan complete rows and pin the roving tab stop without materializing
 * the gap between it and the current scrolling position. */
export function windowedIndices(count: number, columns: number, stride: number, top: number, height: number, pinned: number) {
  const start = Math.min(count, Math.max(0, Math.floor(top / stride) - 3) * columns)
  const end = Math.min(count, Math.max(0, Math.ceil((top + height) / stride) + 3) * columns)
  return { start, end: Math.max(start, end), pinned: pinned >= 0 && pinned < count && (pinned < start || pinned >= end) ? pinned : -1 }
}



