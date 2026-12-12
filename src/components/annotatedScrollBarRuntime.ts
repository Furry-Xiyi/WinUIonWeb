export class AnnotatedScrollBarLabel {
  constructor(readonly Content: unknown, readonly ScrollOffset: number) {}
}
export const AnnotatedScrollBarScrollingEventKind = Object.freeze({
  Click: 'Click', Drag: 'Drag', IncrementButton: 'IncrementButton', DecrementButton: 'DecrementButton',
} as const)
export type AnnotatedScrollBarScrollingEventKind = typeof AnnotatedScrollBarScrollingEventKind[keyof typeof AnnotatedScrollBarScrollingEventKind]
export class AnnotatedScrollBarDetailLabelRequestedEventArgs {
  Content: unknown = null
  constructor(readonly ScrollOffset: number) {}
}
export class AnnotatedScrollBarScrollingEventArgs {
  Cancel = false
  constructor(readonly ScrollOffset: number, readonly ScrollingEventKind: AnnotatedScrollBarScrollingEventKind) {}
}
export interface AnnotatedScrollController {
  SetValues(Minimum: number, Maximum: number, Offset: number, ViewportSize: number): void
  SetScrollRequestHandler(Handler: ((Offset: number, Kind: AnnotatedScrollBarScrollingEventKind) => void) | undefined): void
}
export type AnnotatedScrollPresenter = HTMLElement & { VerticalScrollController: AnnotatedScrollController | null }

export function getVisibleAnnotatedLabels(labels: readonly AnnotatedScrollBarLabel[], height: number, factor: number, sizes: ReadonlyMap<number, number>) {
  const available = labels.map((label, index) => ({ label, index, top: label.ScrollOffset * factor, height: sizes.get(index) ?? 13 }))
    .filter(row => Number.isFinite(row.top) && row.top >= 0 && row.top + row.height <= height)
    .sort((left, right) => left.top - right.top || left.index - right.index)
  // Native WinUI gives the lower label precedence, but keeps the first
  // label unless its collision is with the last label.
  const visible: typeof available = []
  const last = available.at(-1)
  for (let ix = available.length - 1; ix >= 0; ix--) {
    const row = available[ix]!
    const lower = visible.at(-1)
    if (lower && row.top + row.height >= lower.top) {
      if (row.index !== 0 || lower === last) continue
      visible.pop()
    }
    visible.push(row)
  }
  return new Set(visible.map(row => row.index))
}
