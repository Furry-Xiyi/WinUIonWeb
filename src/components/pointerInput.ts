import { appSurfaceFor, isBrowserInteractionTarget } from './nativeAppInteraction'
import { installFocusInput, focusElementWithInput, type InteractionInput } from './focusInput'
export { getInteractionInput, getFocusOpeningInput, type InteractionInput } from './focusInput'

// Distinguish persistent hover from a temporary touch preview.
export const isHoverPointer = (event: PointerEvent): boolean => event.pointerType !== 'touch'

type TouchPress = {
  pointerId: number
  target: Element
  visual: Element | null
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
// Hosts whose templates use CSS :active. Limit feedback to the innermost
// control so a button in a list row does not also press the row.
const pressHostSelector = [
  'button[class*="win-"]', '.win-text-hyperlink', '.win-hyperlink-button',
  '.commandbar-more-button', '.calendar-header button', '.calendar-item', '.picker-hit-target',
  '.cp-more-button', '.flip-btn', '.win-textbox-action-button', '.win-password-reveal',
  '.win-checkbox', '.win-radio-button', '.win-switch-wrap', '.win-expander-header',
  '.win-combo-btn', '.win-combo-editable', '.win-combo-item', '.win-list-box-item',
  '.win-list-item', '.win-grid-item', '.win-tree-item', '.win-settings-card.clickable',
  '.uniform-option', '.picker-item', '.swipe-item', '.tv .sortable', '.tv .data-row', '.tv [role="separator"]'
].join(',')
const pressBoundary = pressHostSelector + ',button,a,input,textarea,[role="button"],[role="menuitem"]'

const touchPressVisual = (target: Element) => {
  const host = target.closest(pressBoundary)
  if (!host?.matches(pressHostSelector) || host.matches('.is-disabled, .disabled') ||
      host.closest('[inert], [aria-disabled="true"], :disabled')) return null
  host.setAttribute('data-winui-touch-pressed', '')
  return host
}
let installed = false
// Use a single input-origin policy for every presenter. Never move focus
// away from an editor or its logical target merely to hide a decoration.
export const focusInitialPopupControl = (target: HTMLElement | null | undefined, presenter: HTMLElement | null | undefined, input: InteractionInput, forceMenuFocus = false) => {
  const element = forceMenuFocus && input !== 'keyboard' ? presenter ?? target : target ?? presenter
  focusElementWithInput(element,input)
}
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
  if (touchPress) {
    window.clearTimeout(touchPress.timer)
    touchPress.visual?.removeAttribute('data-winui-touch-pressed')
  }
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
  // Respect host-page interaction outside an opted-in app. Direct named
  // controls still receive the shared touch gesture, not unrelated HTML.
  if(isBrowserInteractionTarget(event.target)||(!appSurfaceFor(event.target)&&!event.target.closest(pressHostSelector+',.win-text-block,.win-rich-text-block,.win-rich-text-overflow,.win-textbox,.win-reb-editor,[data-winui-context-flyout]')))return
  // These targets already use a stationary hold as part of their interaction.
  if (event.target.closest(holdGestureSelector)) return
  const press: TouchPress = { pointerId: event.pointerId, target: event.target, visual: touchPressVisual(event.target),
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
  installFocusInput()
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
  // Redrawing an AnimatedIcon can detach a captured SVG path mid-press.
  // Only a loss on the control itself ends its visual feedback.
  document.addEventListener('lostpointercapture', event => {
    if (touchPress?.pointerId === event.pointerId && event.target === touchPress.visual)
      touchPress.visual?.removeAttribute('data-winui-touch-pressed')
  }, true)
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
