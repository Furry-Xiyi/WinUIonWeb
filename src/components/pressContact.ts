import { isContextHoldRelease } from './pointerInput'
/** Shared logical press region and direct-manipulation arbitration.
 * Pointer capture keeps the pressed host stable for mouse, pen and touch.
 * A real native scroll/pinch must still be allowed to cancel the press.
 */
export type PressBounds = { left: number; right: number; top: number; bottom: number; width: number; height: number }
const logicalBounds = new WeakMap<HTMLElement, PressBounds>()
export const pressBounds = (root: HTMLElement | null | undefined) => root ? logicalBounds.get(root) : undefined
export const setPressBounds = (root: HTMLElement, rect: PressBounds) => logicalBounds.set(root, rect)
export const clearPressBounds = (root: HTMLElement) => logicalBounds.delete(root)
export const contactContains = (root: HTMLElement | null | undefined, x: number, y: number) => {
  const r = pressBounds(root) ?? root?.getBoundingClientRect()
  return !!r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom
}

type Contact = { id: number; x: number; y: number; start: number; axes: [boolean, boolean]; decision?: 'press' | 'scroll'; reserved?: boolean }
const scrollAxes = (root: HTMLElement): [boolean, boolean] => {
  let x = false, y = false
  const doc = root.ownerDocument
  for (let el: HTMLElement | null = root; el; el = el.parentElement) {
    const css = doc.defaultView!.getComputedStyle(el)
    if (/^(auto|scroll|overlay)$/.test(css.overflowX) && el.scrollWidth > el.clientWidth + 1) x = true
    if (/^(auto|scroll|overlay)$/.test(css.overflowY) && el.scrollHeight > el.clientHeight + 1) y = true
  }
  const page = doc.scrollingElement
  return [x || !!page && page.scrollWidth > page.clientWidth + 1, y || !!page && page.scrollHeight > page.clientHeight + 1]
}
const registered = new WeakMap<HTMLElement, { effects: Set<() => boolean>; dispose: () => void }>()
// Touch manipulation is decided by the browser at the first significant move.
// Reserve only a deliberate held contact or a non-scroll-axis drag. Immediate
// gestures in a scrollable direction and multi-finger gestures remain native.
export function registerPressContact(root: HTMLElement, isEffect: () => boolean = () => true) {
  const existing = registered.get(root)
  if (existing) { existing.effects.add(isEffect); return () => unregister(root, isEffect) }
  const effects = new Set([isEffect])
  const abort = new AbortController()
  let contact: Contact | undefined
  let target: EventTarget | undefined
  let release: { event: PointerEvent; delivered: boolean; synthesized: boolean; timer: number } | undefined
  const clearRelease = () => { if (release) window.clearTimeout(release.timer); release = undefined }
  const reset = () => {
    target?.removeEventListener('touchmove', move as EventListener)
    target = undefined; contact = undefined
  }
  function move(e: TouchEvent) {
    if (!contact || e.touches.length !== 1) { reset(); return }
    const t = Array.from(e.touches).find(t => t.identifier === contact!.id)
    if (!t) return
    const dx = Math.abs(t.clientX - contact.x), dy = Math.abs(t.clientY - contact.y)
    if (!contact.decision && Math.max(dx, dy) >= 3) {
      const scroll = dx > dy ? contact.axes[0] : contact.axes[1]
      contact.decision = scroll && performance.now() - contact.start < 180 ? 'scroll' : 'press'
    }
    if (contact.decision === 'press' && e.cancelable) { e.preventDefault(); contact.reserved = true }
  }
  root.addEventListener('touchstart', e => {
    reset()
    if (e.touches.length !== 1 || ![...effects].some(test => test()) || root.matches(':disabled,[aria-disabled="true"]') || root.closest('[inert]')) return
    // If another registered control owns the hit, do not claim its gesture.
    const owner = e.composedPath().find(el => el instanceof HTMLElement && [...(registered.get(el)?.effects ?? [])].some(test => test()))
    if (owner !== root) return
    const t = e.changedTouches[0]
    if (!t || !contactContains(root, t.clientX, t.clientY)) return
    contact = { id: t.identifier, x: t.clientX, y: t.clientY, start: performance.now(), axes: scrollAxes(root) }
    // The AnimatedIcon SVG may redraw and detach the original touch target.
    // Keep a listener on that exact target as well as the stable host.
    target = e.target ?? undefined
    if (target !== root) target?.addEventListener('touchmove', move as EventListener, { passive: false })
  }, { passive: true, signal: abort.signal })
  root.addEventListener('touchmove', move, { passive: false, signal: abort.signal })
  // Preventing a touch pan may suppress the browser's click. Restore only
  // a retained contact released inside its original logical host. A native
  // click, if present, wins; never activate the control under a captured finger.
  root.addEventListener('pointerdown', clearRelease, { capture: true, signal: abort.signal })
  root.addEventListener('pointerup', event => {
    if (event.pointerType === 'touch' && contact?.reserved && contactContains(root, event.clientX, event.clientY) && !isContextHoldRelease(event)) {
      clearRelease()
      const pending = {event, delivered: false, synthesized: false, timer: 0}
      release = pending
      pending.timer = window.setTimeout(() => {
        if (release !== pending || pending.delivered || !root.isConnected || root.matches(':disabled,[aria-disabled="true"]')) return
        pending.synthesized = true
        root.dispatchEvent(new PointerEvent('click', {bubbles: true, cancelable: true, composed: true, detail: 1, button: 0, pointerType: 'touch', pointerId: event.pointerId, clientX: event.clientX, clientY: event.clientY, isPrimary: true}))
      }, 0)
    }
    reset()
  }, { capture: true, passive: true, signal: abort.signal })
  root.addEventListener('click', event => {
    if (!release || event.detail === 0) return
    if (release.synthesized && event.isTrusted) { event.preventDefault(); event.stopImmediatePropagation() }
    else if (event.isTrusted) release.delivered = true
  }, { capture: true, signal: abort.signal })
  for (const type of ['pointercancel', 'touchend', 'touchcancel'] as const) root.addEventListener(type, reset, { capture: true, passive: true, signal: abort.signal })
  registered.set(root, { effects, dispose: () => { clearRelease(); reset(); abort.abort() } })
  return () => unregister(root, isEffect)
}
function unregister(root: HTMLElement, effect: () => boolean) {
  const record = registered.get(root)
  record?.effects.delete(effect)
  if (record && record.effects.size === 0) { record.dispose(); registered.delete(root) }
}

