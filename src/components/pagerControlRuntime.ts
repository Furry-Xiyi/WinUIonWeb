export const PagerControlDisplayMode = Object.freeze({ Auto: 'Auto', ComboBox: 'ComboBox', NumberBox: 'NumberBox', ButtonPanel: 'ButtonPanel' } as const)
export type PagerControlDisplayMode = typeof PagerControlDisplayMode[keyof typeof PagerControlDisplayMode]
export const PagerControlButtonVisibility = Object.freeze({ Visible: 'Visible', HiddenOnEdge: 'HiddenOnEdge', Hidden: 'Hidden' } as const)
export type PagerControlButtonVisibility = typeof PagerControlButtonVisibility[keyof typeof PagerControlButtonVisibility]
export class PagerControlSelectedIndexChangedEventArgs {
  constructor(readonly PreviousPageIndex: number, readonly NewPageIndex: number) {}
}
export class PagerControlTemplateSettings {
  constructor(readonly Pages: readonly number[] = [], readonly NumberPanelItems: readonly (number | '…')[] = []) {}
}

export function getPagerControlPanelItems(count: number, index: number, showEnds = true): (number | '…')[] {
  if (count < 0) return index < 3 ? [1, 2, 3, 4, 5] : [1, '…', index, index + 1, index + 2]
  if (count < 8) return Array.from({ length: count }, (_, i) => i + 1)
  if (index < 4) return showEnds ? [1, 2, 3, 4, 5, '…', count] : [1, 2, 3, 4, 5]
  if (index >= count - 4) {
    const last = [count - 4, count - 3, count - 2, count - 1, count]
    return showEnds ? [1, '…', ...last] : last
  }
  const near = [index, index + 1, index + 2]
  return showEnds ? [1, '…', ...near, '…', count] : near
}
