import { acrylicResource, acrylicVariantScale } from './acrylicResources'
import { isAcrylicBrush } from './brushCore'
import type { SystemBackdropConfig } from './systemBackdrop'

/** A system-level material recipe, not an element's XAML Background brush. */
export interface SystemBackdropBrushProfile {
  TintColor: string
  TintOpacity: number
  LuminosityOpacity: number
  FallbackColor: string
}

// Color descriptions in AcrylicBrush are ARGB. Preserve translucent overrides;
 // return the original six-digit color for the opaque default resources.
const plainOpaque = (color: string) => /^#FF[\da-f]{6}$/i.test(color) ? '#' + color.slice(3) : color

const unit = (number: number | undefined, fallback: number) =>
  number !== undefined && Number.isFinite(number) ? Math.max(0, Math.min(1, number)) : fallback

export function getDesktopAcrylicBrushProfile(
  theme: 'Light' | 'Dark',
  config: Extract<SystemBackdropConfig, { Type: 'DesktopAcrylic' }>,
): SystemBackdropBrushProfile {
  const brush = acrylicResource('AcrylicBackgroundFillColorBaseBrush', theme === 'Dark' ? 'dark' : 'light')
  if (!isAcrylicBrush(brush)) throw new Error('The AcrylicBackgroundFillColorBaseBrush resource is missing.')
  const scale = acrylicVariantScale(config.Kind)
  return {
    TintColor: config.TintColor ?? plainOpaque(brush.TintColor),
    TintOpacity: unit(config.TintOpacity, brush.TintOpacity * scale),
    LuminosityOpacity: unit(config.LuminosityOpacity, (brush.TintLuminosityOpacity ?? 0) * scale),
    FallbackColor: config.FallbackColor ?? plainOpaque(brush.FallbackColor),
  }
}

export function systemBackdropFallbackColor(theme: 'Light' | 'Dark', config?: SystemBackdropConfig | null): string {
  if (config?.FallbackColor) return config.FallbackColor
  if (config?.Type === 'DesktopAcrylic') return getDesktopAcrylicBrushProfile(theme, config).FallbackColor
  return theme === 'Dark' ? '#202020' : '#F3F3F3'
}
