import { layoutPixelScale } from './frameworkLayoutRounding'
import { pixelRoundingEnabled } from './pixelRounding'

/** Match WinUI layout rounding for the bar's reserved cross-axis dimensions.
 * The six-DIP transparent stroke remains a paint inset, not a layout width.
 * Both ScrollViewer and ScrollView use these same geometry resources. */
export function scrollBarGeometryStyle(view: Window | null | undefined, useLayoutRounding: unknown = true) {
  const ratio = layoutPixelScale(view)
  const round = pixelRoundingEnabled(useLayoutRounding) && !!(view as (Window & typeof globalThis) | null | undefined)?.CSS?.supports('width', 'round(nearest, 12px, 1px)')
  const resource = (name: string, value: number) => {
    const dip = 'var(--' + name + ', ' + value + 'px)'
    return round ? 'round(nearest, calc(' + dip + ' + 0.001px), ' + (1 / ratio) + 'px)' : dip
  }
  return {
    '--wui-scrollbar-size': resource('ScrollBarSize', 12),
    '--wui-scrollbar-collapsed-vertical': resource('ScrollBarVerticalThumbMinWidth', 8),
    '--wui-scrollbar-collapsed-horizontal': resource('ScrollBarHorizontalThumbMinHeight', 8),
  }
}


