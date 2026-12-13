// WinUI only enters PointerOver when the pointer is capable of hovering.
export const isHoverPointer = (event: PointerEvent): boolean => event.pointerType !== 'touch'

type TouchPress = {
  pointerId: number
  target: Element
  clientX: number
  clientY: number
  timer: number
  contextRequested: boolean
}

type SuppressedTouch = {
  pointerId: number
  target: Element
  clientX: number
  clientY: number
  expiresAt: number
}

const longPressDelay = 500
const movementThreshold = 12
const holdGestureSelector = '.win-scrollbar, .win-repeat-button, .win-slider-thumb, .wui-ink-canvas, [data-winui-hold-gesture]'
let installed = false
let touchPress: TouchPress | null = null
let suppressedTouch: SuppressedTouch | null = null
const nativeHoldPoints = new WeakMap<MouseEvent, { X: number; Y: number }>()

export const contextRequestPoint = (event: MouseEvent, target: Element) => {
  const hold = nativeHoldPoints.get(event)
  if (hold) return hold
  if (event.button === 2 || event.clientX || event.clientY) return { X: event.clientX, Y: event.clientY }
  const rect = target.getBoundingClientRect()
  return { X: rect.left, Y: rect.bottom }
}

const clearTouchPress = () => {
  if (touchPress) window.clearTimeout(touchPress.timer)
  touchPress = null
}
const relatedTargets = (first: Node, second: Node) =>
  first === second || first.contains(second) || second.contains(first)

const suppressRelease = (press: TouchPress) => {
  press.contextRequested = true
  suppressedTouch = { pointerId: press.pointerId, target: press.target, clientX: press.clientX,
    clientY: press.clientY, expiresAt: Date.now() + 1200 }
}

export const isContextHoldRelease = (event: PointerEvent) =>
  event.pointerType === 'touch' && event.pointerId === suppressedTouch?.pointerId
  && Date.now() <= suppressedTouch.expiresAt

const onTouchPointerDown = (event: PointerEvent) => {
  if (event.pointerType !== 'touch') { suppressedTouch = null; return }
  clearTouchPress()
  if (!event.isPrimary || event.button !== 0 || !(event.target instanceof Element)) return
  suppressedTouch = null
  // These targets already use a stationary hold as part of their interaction.
  if (event.target.closest(holdGestureSelector)) return
  const press: TouchPress = { pointerId: event.pointerId, target: event.target,
    clientX: event.clientX, clientY: event.clientY, timer: 0, contextRequested: false }
  press.timer = window.setTimeout(() => {
    if (touchPress !== press || !press.target.isConnected || press.contextRequested) return
    suppressRelease(press)
    press.target.dispatchEvent(new MouseEvent('contextmenu', {
      bubbles: true, cancelable: true, composed: true, view: window, button: 2,
      clientX: press.clientX, clientY: press.clientY, screenX: event.screenX, screenY: event.screenY,
    }))
  }, longPressDelay)
  touchPress = press
}

const onTouchPointerMove = (event: PointerEvent) => {
  const press = touchPress
  if (press?.pointerId === event.pointerId &&
      Math.hypot(event.clientX - press.clientX, event.clientY - press.clientY) > movementThreshold) clearTouchPress()
}

const onTouchPointerEnd = (event: PointerEvent) => {
  const press = touchPress
  if (event.type === 'pointerup' && isContextHoldRelease(event) && suppressedTouch)
    suppressedTouch.expiresAt = Date.now() + 1200
  if (press?.pointerId === event.pointerId) clearTouchPress()
}

const onNativeContextMenu = (event: MouseEvent) => {
  // The synthesized event is the same event shape consumed by WinUI controls.
  // A native long-press event can arrive before or after our timer.
  if (!event.isTrusted || !(event.target instanceof Node)) return
  if (event.target instanceof Element && document.documentElement.classList.contains('winui-touch-input')
      && event.target.closest(holdGestureSelector)) {
    event.preventDefault()
    event.stopImmediatePropagation()
    return
  }
  const press = touchPress
  const recent = suppressedTouch
  const near = (point: { clientX: number; clientY: number }) =>
    Math.hypot(event.clientX - point.clientX, event.clientY - point.clientY) <= movementThreshold * 2
  if (recent && Date.now() <= recent.expiresAt && relatedTargets(recent.target, event.target) && near(recent)) {
    event.preventDefault()
    event.stopImmediatePropagation()
    return
  }
  if (press && relatedTargets(press.target, event.target) && near(press)) {
    nativeHoldPoints.set(event, { X: press.clientX, Y: press.clientY })
    suppressRelease(press)
    window.clearTimeout(press.timer)
  }
}

const onClick = (event: MouseEvent) => {
  const pending = suppressedTouch
  if (!pending) return
  if (Date.now() > pending.expiresAt) { suppressedTouch = null; return }
  if (event.detail === 0 || Math.hypot(event.clientX - pending.clientX, event.clientY - pending.clientY) > movementThreshold * 2) return
  // The menu can intercept the click at the original tap point. A fresh
  // pointerdown clears this guard, so a second tap can select a menu item.
  event.preventDefault()
  event.stopImmediatePropagation()
  suppressedTouch = null
}

export const installPointerInput = (): void => {
  if (installed || typeof document === 'undefined') return
  installed = true
  const root = document.documentElement
  const update = (event: PointerEvent) => {
    if (event.pointerType === 'touch') root.classList.add('winui-touch-input')
    else if (event.pointerType === 'mouse' || event.pointerType === 'pen') root.classList.remove('winui-touch-input')
  }
  document.addEventListener('pointerdown', update, true)
  document.addEventListener('pointermove', update, true)
  document.addEventListener('pointerdown', onTouchPointerDown, true)
  document.addEventListener('pointermove', onTouchPointerMove, true)
  document.addEventListener('pointerup', onTouchPointerEnd, true)
  document.addEventListener('pointercancel', onTouchPointerEnd, true)
  document.addEventListener('contextmenu', onNativeContextMenu, true)
  document.addEventListener('click', onClick, true)
  document.addEventListener('scroll', clearTouchPress, { capture: true, passive: true })
  document.addEventListener('keydown', event => {
    if (['Tab', 'Enter', ' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) {
      root.classList.remove('winui-touch-input')
    }
  }, true)
  window.addEventListener('blur', clearTouchPress)
}
