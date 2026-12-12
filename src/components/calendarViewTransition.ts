/** The shared transition used by CalendarView's Month / Year / Decade views. */
export interface CalendarViewTransitionOptions {
  zoomOut: boolean
  outgoingScale?: number
  incomingScale?: number
  outgoingStartScale?: number
  outgoingStartOpacity?: number
  incomingStartOpacity?: number
  outgoingStartX?: number
  outgoingStartY?: number
}

export function animateCalendarViewTransition(outgoing: HTMLElement, incoming: HTMLElement, options: CalendarViewTransitionOptions): Animation[] {
  if (!outgoing.animate || !incoming.animate || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return []
  const { zoomOut, outgoingScale = 1, incomingScale = 1, outgoingStartScale = outgoingScale,
    outgoingStartOpacity = 1, incomingStartOpacity = 0, outgoingStartX = 0, outgoingStartY = 0 } = options
  const easing = 'cubic-bezier(0,0,0,1)'
  const departure = zoomOut ? .84 : 1.29
  const arrival = zoomOut ? 1.29 : .84
  return [
    outgoing.animate([
      { opacity: outgoingStartOpacity, transform: `translate(${outgoingStartX}px, ${outgoingStartY}px) scale(${outgoingStartScale})` },
      { opacity: 0, transform: `scale(${outgoingScale * departure})` }
    ], { duration: 150, easing, fill: 'forwards' }),
    incoming.animate([
      { opacity: incomingStartOpacity, transform: `scale(${incomingScale * arrival})` },
      { opacity: 1, transform: `scale(${incomingScale})` }
    ], { delay: 150, duration: 350, easing, fill: 'both' })
  ]
}
