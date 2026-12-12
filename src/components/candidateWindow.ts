type CandidateContext = EventTarget & { getCandidateWindowClientRect(): DOMRectReadOnly }
type WebView = EventTarget & { postMessage?: (message: unknown) => void }

export const candidateWindowHost = (view: Window) =>
  (view as Window & { chrome?: { webview?: WebView } }).chrome?.webview

// Use the same viewport CSS coordinates as TextEditControlBounds in the
// outgoing alignment request. An empty rectangle means the IME has closed.
export function observeCandidateWindow(field: HTMLElement, changed: (bounds: DOMRectReadOnly) => void) {
  const context = (field as HTMLElement & { msGetInputContext?(): CandidateContext }).msGetInputContext?.()
  const host = candidateWindowHost(window)
  const update = () => { if (context) changed(context.getCandidateWindowClientRect()) }
  const hide = () => changed(new DOMRectReadOnly())
  const message = (event: Event) => {
    const data = (event as MessageEvent).data
    if (data?.type !== 'candidateWindowBoundsChanged' || !data.Bounds || document.activeElement !== field) return
    const { x, y, width, height } = data.Bounds
    if ([x, y, width, height].every(Number.isFinite) && width >= 0 && height >= 0) {
      changed(new DOMRectReadOnly(x, y, width, height))
    }
  }
  context?.addEventListener('MSCandidateWindowShow', update)
  context?.addEventListener('MSCandidateWindowUpdate', update)
  context?.addEventListener('MSCandidateWindowHide', hide)
  host?.addEventListener?.('message', message)
  return () => {
    context?.removeEventListener('MSCandidateWindowShow', update)
    context?.removeEventListener('MSCandidateWindowUpdate', update)
    context?.removeEventListener('MSCandidateWindowHide', hide)
    host?.removeEventListener?.('message', message)
  }
}

// Without native bounds, approximate one Microsoft Pinyin row (38 DIPs).
// Page zoom changes the CSS pixel size but not the system candidate window.
export function estimatedCandidateBottom(controlBottom: number, view: Window) {
  const dpr = view.devicePixelRatio || 1
  const pixelsPerCssPixel = dpr * (view.visualViewport?.scale || 1)
  const displayScale = view.outerWidth ? dpr * view.innerWidth / view.outerWidth : dpr
  // A sidebar or an embedded view can distort the window width ratio.
  // Fall back to Windows' 25% display steps, preferring the lower step at
  // ties (125% display at 110% zoom gives a browser DPR of 1.375).
  const nearestScale = Math.round(displayScale * 4) / 4
  const fallbackScale = Math.max(1, Math.ceil(dpr * 4 - 0.5) / 4)
  const scale = nearestScale >= 1 && Math.abs(displayScale - nearestScale) < 0.05 ? nearestScale : fallbackScale
  const rowPixels = Math.round(38 * scale)
  return (Math.round(controlBottom * pixelsPerCssPixel) + rowPixels) / pixelsPerCssPixel
}
