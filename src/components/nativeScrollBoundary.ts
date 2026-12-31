import { watch, type Ref } from 'vue'

type Chain = 'Auto' | 'Always' | 'Never'
type Axis = 'x' | 'y'
const position = (el: Element, axis: Axis) => axis === 'x' ? el.scrollLeft : el.scrollTop
const range = (el: Element, axis: Axis) => axis === 'x'
  ? el.scrollWidth - el.clientWidth : el.scrollHeight - el.clientHeight

// With auto, a gesture starting at a limit can be latched to an unscrollable
// root. Keep the browser's local edge effect when no ancestor can take over.
// Re-evaluate only after layout changes or a completed native scroll.
export function useNativeScrollBoundary(
  viewport: Ref<HTMLElement | undefined | null>,
  chain: (axis: Axis) => Chain,
) {
  let update = () => {}
  watch([viewport, () => chain('x'), () => chain('y')] as const, ([view, horizontal, vertical], _, cleanup) => {
    if (!view) return
    const doc = view.ownerDocument
    const parents: HTMLElement[] = []
    for (let node = view.parentElement; node; node = node.parentElement) {
      if (node === doc.scrollingElement || node.matches('.win-scroll-presenter,.win-scroll-viewer-viewport') ||
          (node.scrollHeight > node.clientHeight || node.scrollWidth > node.clientWidth) &&
          /auto|scroll/.test(getComputedStyle(node).overflow)) parents.push(node)
    }
    function behavior(el: HTMLElement, axis: Axis, mode: Chain) {
      const max = range(el, axis)
      if (max > 0 && mode === 'Never') return 'contain'
      if (mode === 'Always' || max <= 0) return 'auto'
      const here = position(el, axis)
      for (const parent of parents) {
        const limit = range(parent, axis)
        if (limit <= 0) continue
        const css = getComputedStyle(parent)
        const overflow = axis === 'x' ? css.overflowX : css.overflowY
        if (overflow === 'hidden' || overflow === 'clip') continue
        if (axis === 'x' && (css.direction === 'rtl' || getComputedStyle(el).direction === 'rtl')) return 'auto'
        const at = position(parent, axis)
        if (here <= 1 ? at > 1 : here >= max - 1 ? at < limit - 1 : true) return 'auto'
        if ((axis === 'x' ? css.overscrollBehaviorX : css.overscrollBehaviorY) !== 'auto') break
      }
      return 'contain'
    }
    update = () => {
      if (!view.isConnected || view.dataset.winuiRefreshPull) return
      const x = behavior(view, 'x', horizontal), y = behavior(view, 'y', vertical)
      if (view.style.overscrollBehaviorX !== x) view.style.overscrollBehaviorX = x
      if (view.style.overscrollBehaviorY !== y) view.style.overscrollBehaviorY = y
    }
    const events = new AbortController()
    for (const node of [view, ...parents]) {
      const target = node === doc.scrollingElement ? doc : node
      target.addEventListener('scrollend', update, { passive: true, signal: events.signal })
    }
    update()
    cleanup(() => { events.abort(); update = () => {} })
  }, { flush: 'post' })
  return () => update()
}
