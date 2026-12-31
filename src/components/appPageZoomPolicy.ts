/** Optional application-surface page-zoom policy.
 * This does not change browser/OS DPI, page zoom, text scale or layout geometry.
 * Only cancels cancelable zoom gestures delivered to the opted-in app surface.
 */
export interface AppPageZoomPolicyOptions {
  /** Include teleported app presenters which are not DOM descendants of root. */
  inSurface?: (target: EventTarget | null) => boolean
  /** Set false to retain touchscreen pinch zoom for an opted-in app surface. */
  suppressTouchPinch?: boolean
}

function withoutPinch(action: string): string {
  if (action === 'auto' || action === 'manipulation' || !action) return 'pan-x pan-y'
  const remaining = action.split(/\s+/).filter(part => part !== 'pinch-zoom').join(' ')
  return remaining || 'none'
}

/** Install only for an explicitly opted-in app. A host that owns the entire
 * document may also configure its viewport meta itself; a library must not
 * change that document-wide setting for a merely embedded component.
 */
export function installAppPageZoomPolicy(
  root: HTMLElement | Document,
  options: AppPageZoomPolicyOptions = {},
): () => void {
  const wholeDocument = root.nodeType === 9
  const document = wholeDocument ? root as Document : (root as HTMLElement).ownerDocument
  const surface = wholeDocument ? document.documentElement : root as HTMLElement
  const suppressTouchPinch = options.suppressTouchPinch !== false
  let lastPointerInSurface = false
  let disposed = false

  const belongs = (target: EventTarget | null): boolean =>
    wholeDocument || Boolean(target && 'nodeType' in target &&
      (options.inSurface ? options.inSurface(target) : surface.contains(target as Node)))

  const inScope = (event: Event): boolean =>
    wholeDocument || (options.inSurface ? belongs(event.target) : belongs(event.target) || event.composedPath().some(belongs))

  const onPointerDown = (event: PointerEvent) => { lastPointerInSurface = inScope(event) }
  const onWheel = (event: WheelEvent) => {
    // Trackpad pinch is delivered as a ctrlKey wheel event by Chromium.
    // Bubble rather than capture: ScrollView/ScrollViewer and custom child
    // controls can first preventDefault() to implement their own content zoom.
    if (event.ctrlKey && !event.altKey && event.cancelable && !event.defaultPrevented && inScope(event)) {
      event.preventDefault()
    }
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.isComposing ||
      !event.cancelable || event.defaultPrevented) return
    const zoomKey = ['+', '=', '-', '0', 'Add', 'Subtract'].includes(event.key)
    if (!zoomKey) return
    // Non-focusable surface background clicks often leave keyboard focus on
    // body. Scope those shortcuts to the last pointer interaction, not to
    // unrelated content surrounding an embedded app.
    if (inScope(event) || (lastPointerInSurface &&
      (event.target === document.body || event.target === document.documentElement))) {
      event.preventDefault()
    }
  }
  const onGesture = (event: Event) => {
    // Safari's legacy gesture events when delivered to the app (not standard).
    if (event.cancelable && !event.defaultPrevented && inScope(event)) event.preventDefault()
  }

  // Ctrl-wheel needs a non-passive listener to cancel browser page zoom.
  // All ordinary wheel events take a constant-time no-op path; don't stop
  // propagation, and don't intercept one-finger touch events or editing keys.
  document.addEventListener('wheel', onWheel, { passive: false })
  document.addEventListener('keydown', onKeyDown)
  if (!wholeDocument) document.addEventListener('pointerdown', onPointerDown, { capture: true, passive: true })

  let previousTouchAction = ''
  let previousTouchPriority = ''
  let installedTouchAction = ''
  if (suppressTouchPinch) {
    // Preserve pan directions and child control gestures. No global viewport
    // rewrite and no touchstart/touchmove preventDefault() (would affect scroll).
    previousTouchAction = surface.style.getPropertyValue('touch-action')
    previousTouchPriority = surface.style.getPropertyPriority('touch-action')
    const action = document.defaultView?.getComputedStyle(surface).touchAction ?? 'auto'
    installedTouchAction = withoutPinch(action)
    if (installedTouchAction !== action) surface.style.setProperty('touch-action', installedTouchAction)
    else installedTouchAction = ''
    document.addEventListener('gesturestart', onGesture, { passive: false })
    document.addEventListener('gesturechange', onGesture, { passive: false })
  }
  return () => {
    if (disposed) return
    disposed = true
    document.removeEventListener('wheel', onWheel)
    document.removeEventListener('keydown', onKeyDown)
    document.removeEventListener('pointerdown', onPointerDown, true)
    document.removeEventListener('gesturestart', onGesture)
    document.removeEventListener('gesturechange', onGesture)
    if (installedTouchAction && surface.style.getPropertyValue('touch-action') === installedTouchAction &&
      !surface.style.getPropertyPriority('touch-action')) {
      if (previousTouchAction) surface.style.setProperty('touch-action', previousTouchAction, previousTouchPriority)
      else surface.style.removeProperty('touch-action')
    }
  }
}