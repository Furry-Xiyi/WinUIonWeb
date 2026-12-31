import { getCurrentInstance, useAttrs } from 'vue'
import { ElementSoundKind, requestElementSound } from './ElementSoundPlayer'
import { resolveXamlValue } from './xamlRuntime'
import { focusElementWithInput, getFocusOpeningInput, isKeyboardFocusVisible } from './focusInput'

// Popup close restores focus asynchronously in some templates. The Hide cue
// already describes that interaction, so skip only this internal Focus event.
const silentFocus = new WeakSet<HTMLElement>()

export function focusWithoutSound(element: HTMLElement | null, focusVisible?: boolean) {
  if (!element) return
  silentFocus.add(element)
  try { focusElementWithInput(element,focusVisible === undefined ? getFocusOpeningInput() : focusVisible ? 'keyboard' : 'programmatic') } finally { silentFocus.delete(element) }
}
/** Route committed component interactions, not generic DOM clicks. */
export function useInteractionSound() {
  const instance = getCurrentInstance()
  const attrs = useAttrs()
  function play(kind: ElementSoundKind, element: Element | null = null, fallbackMode?: unknown, afterInvoke = false) {
    const mode = resolveXamlValue(attrs.ElementSoundMode ?? attrs.elementSoundMode ?? fallbackMode, instance)
    requestElementSound(kind, element, mode, afterInvoke)
  }
  function focus(event: FocusEvent) {
    const element = event.target
    if (element instanceof HTMLElement && !silentFocus.has(element) && isKeyboardFocusVisible(element) && !element.matches(':disabled, [aria-disabled="true"]')) {
      play(ElementSoundKind.Focus, element)
    }
  }
  return {
    play,
    focus,
    playAfterInvoke: (kind: ElementSoundKind, element: Element | null) => play(kind, element, undefined, true),
  }
}

export { ElementSoundKind }
