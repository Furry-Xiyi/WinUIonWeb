import type { CSSProperties } from 'vue'

/**
 * Web layout descriptor for the non-virtualized children of a LayoutPanel.
 * The two optional callbacks are the web extension point for a custom Layout.
 * CSS performs measure/arrange and reacts to available size and content changes.
 */
export interface LayoutPanelLayout {
  Type?: string
  Orientation?: 'Horizontal' | 'Vertical'
  Spacing?: string | number
  LineSpacing?: string | number
  HorizontalSpacing?: string | number
  VerticalSpacing?: string | number
  MinItemSpacing?: string | number
  MinLineSpacing?: string | number
  MinItemWidth?: string | number
  MinItemHeight?: string | number
  MinRowSpacing?: string | number
  MinColumnSpacing?: string | number
  MaximumRowsOrColumns?: string | number
  ContainerStyle?: (count: number) => CSSProperties
  ItemStyle?: (index: number, count: number) => CSSProperties
}

export const panelLength = (value: unknown, fallback = 0) => {
  const numeric = value == null || value === '' ? fallback : Number(value)
  return Math.max(0, Number.isFinite(numeric) ? numeric : fallback) + 'px'
}

export function panelLayoutStyle(layout: LayoutPanelLayout | null, count: number): CSSProperties {
  if (!layout) return { display: 'grid' }
  if (layout.ContainerStyle) return layout.ContainerStyle(count)
  const horizontal = layout.Orientation === 'Horizontal'
  const row = 'row', column = 'column'
  if (layout.Type === 'FlowLayout' || layout.Type === 'WrapLayout') {
    const vertical = layout.Orientation === 'Vertical'
    const item = panelLength(layout.MinItemSpacing ?? layout.Spacing)
    const line = panelLength(layout.MinLineSpacing ?? layout.LineSpacing)
    return {
      display: 'flex', flexWrap: 'wrap', flexDirection: vertical ? column : row,
      columnGap: layout.HorizontalSpacing != null ? panelLength(layout.HorizontalSpacing) : vertical ? line : item,
      rowGap: layout.VerticalSpacing != null ? panelLength(layout.VerticalSpacing) : vertical ? item : line,
    }
  }
  if (layout.Type === 'UniformGridLayout') {
    const vertical = layout.Orientation === 'Vertical'
    const maxColumns = Math.max(1, Math.floor(Number(layout.MaximumRowsOrColumns) || 0))
    const size = panelLength(vertical ? layout.MinItemHeight : layout.MinItemWidth, 48)
    const track = Math.max(1, Number.parseInt(size)) + 'px'
    const hasMaximum = Number(layout.MaximumRowsOrColumns) > 0
    const spacing = panelLength(vertical ? layout.MinRowSpacing : layout.MinColumnSpacing)
    const trackBasis = hasMaximum
      ? `max(${track}, calc((100% - (${maxColumns} - 1) * ${spacing}) / ${maxColumns}))`
      : track
    const autoTracks = `repeat(auto-fit, minmax(min(100%, ${trackBasis}), 1fr))`
    return {
      display: 'grid', gridAutoFlow: vertical ? 'column' : 'row',
      gridTemplateRows: vertical ? autoTracks : undefined,
      gridTemplateColumns: vertical ? undefined : autoTracks,
      gridAutoRows: vertical ? undefined : panelLength(layout.MinItemHeight, 48),
      gridAutoColumns: vertical ? panelLength(layout.MinItemWidth, 48) : undefined,
      rowGap: panelLength(layout.MinRowSpacing), columnGap: panelLength(layout.MinColumnSpacing),
    }
  }
  return {
    display: 'flex', flexDirection: horizontal ? row : column,
    gap: panelLength(layout.Spacing), alignItems: 'stretch',
  }
}
