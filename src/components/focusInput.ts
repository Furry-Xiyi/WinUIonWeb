/**
 * A popup's initial focus is not keyboard navigation. Browsers can match
 * :focus-visible on programmatic focus (including the very first focus).
 * Model WinUI's Keyboard / Pointer / Programmatic focus origin in one place.
 */
export type InteractionInput = 'keyboard' | 'pointer' | 'programmatic'
const keyboardMark = 'data-winui-keyboard-focus'
const suppressedMark = 'data-winui-focus-suppressed'
const navigates = (event: KeyboardEvent) => !event.isComposing &&
  (['Tab','Enter',' ','Spacebar','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown','ContextMenu','F10'].includes(event.key) || event.altKey && event.key.length === 1)
const stores = new WeakMap<Document, ReturnType<typeof createFocusInput>>()
const html = (e: Element | null): e is HTMLElement => !!e && e.namespaceURI === 'http://www.w3.org/1999/xhtml'

function createFocusInput(doc: Document) {
  const win = doc.defaultView!
  let last: InteractionInput = 'programmatic', gesture: InteractionInput = 'programmatic'
  let override: InteractionInput | undefined, timer: number | undefined
  const mark = (element: Element | null, input: InteractionInput) => {
    if (!html(element) || element === doc.body || element === doc.documentElement) return
    const keyboard = input === 'keyboard'
    const changed = element.hasAttribute(keyboardMark) !== keyboard || element.hasAttribute(suppressedMark) === keyboard
    element.toggleAttribute(keyboardMark,keyboard)
    element.toggleAttribute(suppressedMark,!keyboard)
    if (changed) doc.dispatchEvent(new Event('winui-focus-input-changed'))
  }
  const setGesture = (input: InteractionInput) => {
    last = gesture = input
    if (timer !== undefined) win.clearTimeout(timer)
    // Event handlers and the Vue microtasks they schedule belong to the
    // gesture; a later programmatic opening must not inherit ancient input.
    timer = win.setTimeout(() => { gesture = 'programmatic'; timer = undefined }, 0)
  }
  doc.addEventListener('pointerdown', e => {
    if (!e.isTrusted) return
    setGesture('pointer')
    mark(doc.activeElement,'pointer')
  }, true)
  doc.addEventListener('pointerup', e => { if (e.isTrusted) setGesture('pointer') }, true)
  doc.addEventListener('keydown', e => {
    if (!e.isTrusted || ['Shift','Control','Alt','Meta'].includes(e.key)) return
    last = 'keyboard'
    // Text entry can open a suggestion list (or another programmatic
    // surface), but is not a request to select its first control.
    const navigation = navigates(e)
    if (navigation || e.key === 'Escape') setGesture('keyboard')
    else {
      if (timer !== undefined) win.clearTimeout(timer)
      gesture = 'programmatic'; timer = undefined
    }
    if (navigation) {
      // The browser may retain a false :focus-visible bit on the same
      // tab stop. The shared keyboard marker also reaches CSS and Reveal.
      mark(doc.activeElement,'keyboard')
    }
  }, true)
  doc.addEventListener('keyup', e => {
    if (e.isTrusted && navigates(e)) setGesture('keyboard')
  }, true)
  doc.addEventListener('click', e => {
    // A real keyboard activation has no pointer click count. A synthetic
    // HTMLElement.click() is programmatic, even after a previous Tab key.
    const retainedTouch = e.detail > 0 && (e as PointerEvent).pointerType === 'touch'
    // The shared retained-contact runtime may synthesize a touch click
    // when preventDefault suppressed Chromium's native click. Its explicit
    // pointerType must not inherit a preceding keyboard gesture.
    if (retainedTouch) setGesture('pointer')
    else if (e.isTrusted) setGesture(e.detail > 0 ? 'pointer' : 'keyboard')
  }, true)
  doc.addEventListener('contextmenu', e => {
    if (e.button === 2 || e.isTrusted && last === 'pointer') setGesture('pointer')
    else if (e.isTrusted && last === 'keyboard') setGesture('keyboard')
  }, true)
  doc.addEventListener('focusin', e => {
    if (!html(e.target as Element)) return
    // Actual DOM focus is retained, including native edit caret and ARIA.
    mark(e.target as Element, override ?? gesture)
  }, true)
  doc.addEventListener('focusout', e => {
    if (html(e.target as Element)) {
      const element = e.target as HTMLElement
      element.removeAttribute(keyboardMark)
      element.removeAttribute(suppressedMark)
    }
  }, true)
  return {
    begin(input: 'keyboard' | 'pointer') { setGesture(input); mark(doc.activeElement,input) },
    last: () => last,
    opening: () => override ?? gesture,
    mark,
    focus(element: HTMLElement, input: InteractionInput, preventScroll = true) {
      const previous = override
      override = input
      try {
        mark(element,input)
        // Chromium supports focusVisible; markers provide the same visual
        // policy when an engine ignores this FocusOptions member.
        element.focus({preventScroll,focusVisible:input==='keyboard'} as FocusOptions)
        if (doc.activeElement !== element) {
          element.removeAttribute(keyboardMark)
          element.removeAttribute(suppressedMark)
        } else mark(element,input)
      } finally { override = previous }
    }
  }
}

function inputFor(doc: Document) {
  let store = stores.get(doc)
  if (!store) { store = createFocusInput(doc); stores.set(doc,store) }
  return store
}
export const installFocusInput = (doc = typeof document === 'undefined' ? undefined : document) => {
  if (doc?.defaultView) inputFor(doc)
}
// Native Gamepad API polling is a real device gesture even though it drives
// our component events with synthetic DOM events. Only that internal runtime
// calls this entry point; arbitrary script clicks remain programmatic.
export const beginDeviceFocusInput = (input: 'keyboard' | 'pointer', doc: Document) => inputFor(doc).begin(input)
export const getInteractionInput = (): InteractionInput => typeof document === 'undefined' ? 'programmatic' : inputFor(document).last()
export const getFocusOpeningInput = (): InteractionInput => typeof document === 'undefined' ? 'programmatic' : inputFor(document).opening()
export const focusElementWithInput = (element: HTMLElement | null | undefined, input: InteractionInput = getFocusOpeningInput(), preventScroll = true) => {
  if (element?.ownerDocument.defaultView) inputFor(element.ownerDocument).focus(element,input,preventScroll)
}
export const isKeyboardFocusVisible = (element: Element | null | undefined): boolean => !!element &&
  !element.hasAttribute(suppressedMark) && (element.hasAttribute(keyboardMark) || element.matches(':focus-visible'))





