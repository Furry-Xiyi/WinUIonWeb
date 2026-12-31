import { onBeforeUnmount } from 'vue'
import { AnimatedIcon } from './animatedIconRuntime'
import { contactContains, registerPressContact } from './pressContact'

interface HostState {
  hovered: boolean
  pressed: boolean
  keyboardPressed: boolean
  pointerId?: number
  disposeContact?: () => void
}

// ButtonBase and NavigationViewItem set the attached state on the icon host.
// Keep pointer cleanup at window scope so release outside the host still runs.
export const useAnimatedIconInput = (_selectedStates = false, stateMapper: (state: string, element: HTMLElement) => string = state => state === 'Disabled' ? 'Normal' : state) => {
  const hosts = new Map<HTMLElement, HostState>()
  const stateFor = (element: HTMLElement) => {
    let state = hosts.get(element)
    if (!state) {
      state = { hovered: false, pressed: false, keyboardPressed: false }
      state.disposeContact = registerPressContact(element, () => !!element.querySelector('.win-animated-icon'))
      hosts.set(element, state)
    }
    return state
  }
  const update = (element: HTMLElement) => {
    const state = stateFor(element)
    const disabled = (element as HTMLButtonElement).disabled || element.getAttribute('aria-disabled') === 'true'
    const base = disabled ? 'Disabled' : state.pressed || state.keyboardPressed ? 'Pressed' : state.hovered ? 'PointerOver' : 'Normal'
    AnimatedIcon.SetState(element, stateMapper(base, element))
  }
  const Attach = (element: unknown) => {
    if (!(element instanceof HTMLElement)) return
    if (!hosts.has(element)) update(element)
  }
  const target = (event: Event) => event.currentTarget instanceof HTMLElement ? event.currentTarget : null
  const contains = (element: HTMLElement, event: PointerEvent) => contactContains(element, event.clientX, event.clientY)
  const move = (event: PointerEvent) => {
    for (const [element, state] of hosts) {
      if (state.pointerId !== event.pointerId) continue
      if (!element.isConnected || !(event.buttons & 1)) {
        release(event)
        continue
      }
      const inside = contains(element, event)
      state.pressed = inside
      state.hovered = inside && event.pointerType !== 'touch'
      update(element)
    }
  }
  let trackingMove = false
  const syncTracking = () => {
    const active = [...hosts.values()].some(state => state.pointerId !== undefined)
    if (active === trackingMove) return
    trackingMove = active
    if (active) window.addEventListener('pointermove', move, true)
    else window.removeEventListener('pointermove', move, true)
  }
  const PointerEntered = (event: PointerEvent) => {
    const element = target(event)
    if (!element) return
    const state = stateFor(element)
    if (state.pointerId !== undefined && state.pointerId !== event.pointerId) return
    state.hovered = event.pointerType !== 'touch'
    state.pressed = state.pointerId === event.pointerId && Boolean(event.buttons & 1)
    update(element)
  }
  const PointerExited = (event: PointerEvent) => {
    const element = target(event)
    if (!element) return
    const state = stateFor(element)
    if (state.pointerId !== undefined && state.pointerId !== event.pointerId) return
    if (event.type === 'lostpointercapture') {
      if (event.target !== element) return
      if (state.pointerId === event.pointerId) {
        state.pointerId = undefined
        state.pressed = false
        state.hovered = event.pointerType !== 'touch' && contains(element, event)
      }
      syncTracking()
      update(element)
      return
    }
    state.hovered = false
    state.pressed = false
    if (event.type === 'pointercancel') state.pointerId = undefined
    syncTracking()
    update(element)
  }
  const PointerPressed = (event: PointerEvent) => {
    const element = target(event)
    if (!element || !event.isPrimary || event.button !== 0 || (element as HTMLButtonElement).disabled || element.getAttribute('aria-disabled') === 'true') return
    const state = stateFor(element)
    if (event.pointerType === 'touch') state.hovered = false
    state.pressed = true
    state.pointerId = event.pointerId
    if (event.pointerType !== 'mouse' && !element.hasPointerCapture(event.pointerId)) {
      try { element.setPointerCapture(event.pointerId) } catch { }
    }
    syncTracking()
    update(element)
  }
  const PointerReleased = (event: PointerEvent) => release(event)
  const KeyDown = (event: KeyboardEvent) => {
    if (event.repeat || ![' ', 'Enter'].includes(event.key)) return
    const element = target(event)
    if (!element) return
    stateFor(element).keyboardPressed = true
    update(element)
  }
  const KeyUp = (event: KeyboardEvent) => {
    if (![' ', 'Enter'].includes(event.key)) return
    const element = target(event)
    if (!element) return
    stateFor(element).keyboardPressed = false
    update(element)
  }
  const LostFocus = (event: FocusEvent) => {
    const element = target(event)
    if (!element) return
    stateFor(element).keyboardPressed = false
    update(element)
  }
  const release = (event?: PointerEvent) => {
    for (const [element, state] of hosts) {
      if (!element.isConnected) { state.disposeContact?.(); hosts.delete(element); continue }
      if (event && state.pointerId !== event.pointerId) continue
      state.pressed = false
      state.pointerId = undefined
      if (event) state.hovered = event.type !== 'pointercancel' && event.pointerType !== 'touch' && contains(element, event)
      else { state.keyboardPressed = false; state.hovered = false }
      update(element)
    }
    syncTracking()
  }
  const releasePointer = (event: PointerEvent) => release(event)
  const Reset = () => release()
  const ReleasePresses = () => {
    for (const [element, state] of hosts) {
      if (!element.isConnected) { state.disposeContact?.(); hosts.delete(element); continue }
      state.pressed = false
      state.keyboardPressed = false
      state.pointerId = undefined
      state.hovered = state.hovered && element.matches(':hover')
      update(element)
    }
    syncTracking()
  }
  const Refresh = () => { for (const element of hosts.keys()) update(element) }
  window.addEventListener('pointerup', releasePointer, true)
  window.addEventListener('pointercancel', releasePointer, true)
  window.addEventListener('blur', Reset)
  onBeforeUnmount(() => {
    window.removeEventListener('pointerup', releasePointer, true)
    window.removeEventListener('pointercancel', releasePointer, true)
    window.removeEventListener('blur', Reset)
    window.removeEventListener('pointermove', move, true)
    for (const state of hosts.values()) state.disposeContact?.()
    hosts.clear()
  })
  return { Attach, PointerEntered, PointerExited, PointerPressed, PointerReleased, KeyDown, KeyUp, LostFocus, ReleasePresses, Reset, Refresh }
}
