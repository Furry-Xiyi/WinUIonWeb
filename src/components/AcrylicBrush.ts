import { computed, defineComponent, getCurrentInstance, inject, isRef, onBeforeUnmount, onMounted, ref, watch, type ComponentInternalInstance, type CSSProperties } from 'vue'
import { acrylicColors, clampOpacity, colorString, createAcrylicBrush, cssColor, isAcrylicBrush, isSolidColorBrush, xamlBrushResourceKey, xamlThemeKey, type AcrylicBrushValue } from './brushCore'
import { acrylicResource, acrylicResourceAliases, acrylicVariantScale, isAcrylicResource, type AccentPalette } from './acrylicResources'
import { resolveXamlValue } from './xamlRuntime'
import { uiSettings } from './uiSettings'
import { acrylicNoise } from './acrylicNoise'
import { isGradientBrush, gradientBackground } from './RadialGradientVisual'
import { brushTransformMatrix } from './brushTransform'
import { isImageBrush, imageBrushBackground, brushImageUri, imageBrushLayout } from './ImageBrush'
import { normalizeWinUITheme, useThemeAt } from './actualTheme'
import { onUpdated, type Ref } from 'vue'

type ResourceContext = { Dispose: (callback: () => void) => void }
const propertyNames = ['TintColor', 'TintOpacity', 'TintLuminosityOpacity', 'TintTransitionDuration', 'AlwaysUseFallback', 'FallbackColor', 'Opacity'] as const
const duration = (value: unknown) => {
  if (typeof value === 'number') return Math.max(0, value)
  const time = String(value ?? '').split(':').map(Number)
  const number = Number(value)
  return time.length === 3 ? Math.max(0, ((time[0]! * 60 + time[1]!) * 60 + time[2]!) * 1000) : Math.max(0, Number.isFinite(number) ? number : 500)
}
export const createAcrylicResource = (read: (name: string) => unknown, context?: ResourceContext): AcrylicBrushValue => {
  const brush = createAcrylicBrush()
  const stops = propertyNames.map(name => watch(() => read(name), value => {
    if (value === undefined || value === '') return
    if (name === 'TintColor' || name === 'FallbackColor') brush[name] = colorString(value)
    else if (name === 'TintLuminosityOpacity') brush[name] = value === null ? null : clampOpacity(value)
    else if (name === 'TintTransitionDuration') brush[name] = duration(value)
    else if (name === 'AlwaysUseFallback') brush[name] = value === true || value === 'True'
    else brush[name] = clampOpacity(value)
  }, { immediate: true }))
  context?.Dispose(() => stops.forEach(stop => stop()))
  return brush
}
export const AcrylicBrush = defineComponent({
  name: 'AcrylicBrush', __xamlBrush: true, __createXamlResource: createAcrylicResource,
  inheritAttrs: false,
  props: {
    TintColor: { type: String, default: '#CCFFFFFF' }, TintOpacity: { type: [String, Number], default: 1 },
    TintLuminosityOpacity: { type: [String, Number], default: null }, TintTransitionDuration: { type: [String, Number], default: 500 },
    AlwaysUseFallback: { type: [String, Boolean], default: false }, FallbackColor: { type: String, default: '#00FFFFFF' },
    Opacity: { type: [String, Number], default: 1 }
  },
  setup(props, { expose }) {
    const instance = getCurrentInstance()
    expose(createAcrylicResource(name => resolveXamlValue(props[name as keyof typeof props], instance)))
    return () => null
  }
})
export default AcrylicBrush

const hostTheme = ref<'light' | 'dark'>('light')
const reducedTransparency = ref(false)
const forcedColors = ref(false)
const reducedMotion = ref(false)
let users = 0
let stopHost: (() => void) | undefined
const connectHost = () => {
  if (++users !== 1 || typeof window === 'undefined') return
  const media = ['(prefers-color-scheme: dark)', '(prefers-reduced-transparency: reduce)', '(forced-colors: active)', '(prefers-reduced-motion: reduce)'].map(query => window.matchMedia(query))
  const update = () => {
    const root = document.documentElement
    const explicitTheme = root.dataset.theme
    hostTheme.value = explicitTheme === 'dark' || explicitTheme === 'light' ? explicitTheme
      : root.classList.contains('theme-dark') || root.classList.contains('dark') ? 'dark'
        : root.classList.contains('theme-light') || root.classList.contains('light') ? 'light'
          : media[0]!.matches ? 'dark' : 'light'
    reducedTransparency.value = media[1]!.matches
    forcedColors.value = media[2]!.matches
    reducedMotion.value = media[3]!.matches
  }
  const observer = new MutationObserver(update)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] })
  media.forEach(query => query.addEventListener('change', update))
  update()
  stopHost = () => { observer.disconnect(); media.forEach(query => query.removeEventListener('change', update)) }
}
const disconnectHost = () => { if (--users === 0) { stopHost?.(); stopHost = undefined } }
// Directives also use this when a framework host does not call the brush composable.
export const observeAcrylicPolicy = (): (() => void) => {
  connectHost()
  return disconnectHost
}
const inheritedBrushThemes = new WeakMap<ComponentInternalInstance, Readonly<Ref<'light' | 'dark' | undefined>>>()
const themeFor = (instance: ComponentInternalInstance | null): 'light' | 'dark' => {
  const requested = instance?.props.RequestedTheme
  if (requested === 'Dark' || requested === 'dark') return 'dark'
  if (requested === 'Light' || requested === 'light') return 'light'
  const provided = instance?.provides?.[xamlThemeKey]
  return normalizeWinUITheme(isRef(provided) ? provided.value : provided)
    ?? (instance ? inheritedBrushThemes.get(instance)?.value : undefined) ?? hostTheme.value
}
// WinUI's Light3/Dark1/Dark2 come from one OS palette, irrespective of the requested
// theme. The controls' SystemAccentColor is a theme-specific presentation color
// (e.g. light blue in Dark), not a valid starting color for those shades.
const browserAccentBase = 'var(--winui-system-accent-color, #0078d4)'
const accentShade = (shade: string, weight: number, endpoint: 'white' | 'black') =>
  'var(--winui-acrylic-accent-' + shade + ', var(--winui-system-accent-' + shade + ', color-mix(in srgb, ' + browserAccentBase + ' ' + weight + '%, ' + endpoint + ')))'
const liveAccentPalette: AccentPalette = {
  SystemAccentColorDark1: accentShade('dark-1', 76, 'black'),
  SystemAccentColorDark2: accentShade('dark-2', 57.5, 'black'),
  SystemAccentColorLight3: accentShade('light-3', 35, 'white')
}
export const resolveAcrylicResource = (name: string, instance: ComponentInternalInstance | null) => {
  const scope = instance?.provides?.[xamlBrushResourceKey]
  const resources = (isRef(scope) ? scope.value : scope) as Record<string, unknown> | undefined
  const value = resources?.[name] ?? resources?.[acrylicResourceAliases[name] ?? name]
  if (value && typeof value === 'object' && '__xamlThemeResource' in value) {
    const variants = value as Record<string, unknown>
    return variants[forcedColors.value || uiSettings.IsHighContrast ? 'HighContrast' : themeFor(instance) === 'light' ? 'Light' : 'Dark'] ?? variants.Default
  }
  // Let the painted element resolve these variables. A custom property's computed
  // value can still contain color-mix(), and reading documentElement here loses
  // subtree overrides and never invalidates the reactive brush on accent change.
  const palette = name.startsWith('AccentAcrylic') ? liveAccentPalette : undefined
  return value ?? acrylicResource(name, themeFor(instance), palette, forcedColors.value || uiSettings.IsHighContrast)
}
export const styleFromResolvedBrush = (brush: unknown): CSSProperties => {
  if (isSolidColorBrush(brush)) return { background: brush.Opacity === 1 ? cssColor(brush.Color)
    : `color-mix(in srgb, ${cssColor(brush.Color)} ${clampOpacity(brush.Opacity) * 100}%, transparent)` }
  if (isGradientBrush(brush)) return { background: gradientBackground(brush) }
  if (isImageBrush(brush)) {
    const background=imageBrushBackground(brush)
    if(background!==undefined&&!brush.Transform&&!brush.RelativeTransform)return {background}
    const layout=imageBrushLayout(brush)
    return {background:'transparent','--win-image-brush-uri':brushImageUri(brush),'--win-image-brush-fit':layout.fit,'--win-image-brush-position':layout.position,'--win-image-brush-opacity':String(brush.Opacity),'--win-image-brush-transform':brushTransformMatrix(brush.Transform)?.toString()??'','--win-image-brush-relative-transform':brushTransformMatrix(brush.RelativeTransform)?.toString()??''} as CSSProperties
  }
  if (!isAcrylicBrush(brush)) return { background: brush === null || brush === undefined ? undefined : String(brush) }
  // Reference MaterialHelper disables Acrylic for energy saver, slow effects
  // and AdvancedEffectsEnabled. In-app Acrylic does not fall back on window
  // deactivation; the desktop material controller owns that separate policy.
  const fallback = brush.AlwaysUseFallback || !uiSettings.AdvancedEffectsEnabled || !uiSettings.AreEffectsFast || uiSettings.EnergySaverStatus
    || reducedTransparency.value || forcedColors.value || uiSettings.IsHighContrast
    || typeof CSS !== 'undefined' && !CSS.supports('backdrop-filter', 'blur(1px)') && !CSS.supports('-webkit-backdrop-filter', 'blur(1px)')
  const colors = acrylicColors(brush)
  return {
    background: 'transparent',
    '--acrylic-tint': colors.tint, '--acrylic-luminosity': colors.luminosity,
    '--acrylic-brush-opacity': String(clampOpacity(brush.Opacity)), '--acrylic-opaque': colors.opaque ? '1' : '0',
    '--acrylic-fallback': cssColor(brush.FallbackColor), '--acrylic-noise': `url("${acrylicNoise}")`, '--acrylic-noise-opacity': fallback ? '0' : '.02',
    '--acrylic-fallback-opacity': fallback ? '1' : '0',
    '--acrylic-tint-duration': `${reducedMotion.value ? 1 : duration(brush.TintTransitionDuration)}ms`,
    '--acrylic-fallback-duration': `${reducedMotion.value ? 1 : 167}ms`
  } as CSSProperties
}

const brushReference = (input: string) => input.trim().match(/^\{(?:ThemeResource|StaticResource)\s+([^}]+)\}$|^var\(--([\w]+)\)$/)?.slice(1).find(Boolean)
export const resolveBrushStyle = (input: unknown, instance: ComponentInternalInstance | null = null): CSSProperties => {
  const seen = new Set<string>()
  let brush = input
  while (typeof brush === 'string') {
    if (seen.has(brush)) break
    seen.add(brush)
    const name = brushReference(brush)
    const next = name && isAcrylicResource(name) ? resolveAcrylicResource(name, instance) : resolveXamlValue(brush, instance)
    if (next === brush) break
    brush = next
  }
  return styleFromResolvedBrush(brush)
}

export type AcrylicMaterialTheme = 'Default' | 'Light' | 'Dark'
export interface AcrylicMaterialStyleOptions {
  theme?: AcrylicMaterialTheme
  source?: 'InApp' | 'Background'
  kind?: 'Base' | 'Default'
  /** The Thin variant scales the existing brush's tint and luminosity, not its blur. */
  variant?: 'Base' | 'Thin'
  tintColor?: string
  tintOpacity?: number
  tintLuminosityOpacity?: number
  fallbackColor?: string
}

/** Create the control package's standard window Acrylic style for a native backdrop host. */
export const createAcrylicMaterialStyle = (options: AcrylicMaterialStyleOptions = {}): CSSProperties => {
  const theme = options.theme === 'Dark' ? 'dark' : options.theme === 'Light' ? 'light' : themeFor(null)
  const highContrast = forcedColors.value || uiSettings.IsHighContrast
  const brush = acrylicResource('Acrylic' + (options.source ?? 'Background') + 'FillColor' + (options.kind ?? 'Default') + 'Brush', theme, undefined, highContrast)
  const scale = acrylicVariantScale(options.variant)
  const material = isAcrylicBrush(brush) ? createAcrylicBrush({
    TintColor: options.tintColor ?? brush.TintColor,
    TintOpacity: clampOpacity(options.tintOpacity, brush.TintOpacity * scale),
    TintLuminosityOpacity: Number.isFinite(options.tintLuminosityOpacity) ? clampOpacity(options.tintLuminosityOpacity) : (brush.TintLuminosityOpacity == null ? null : brush.TintLuminosityOpacity * scale),
    TintTransitionDuration: brush.TintTransitionDuration,
    AlwaysUseFallback: brush.AlwaysUseFallback,
    FallbackColor: options.fallbackColor === undefined ? brush.FallbackColor : colorString(options.fallbackColor),
    Opacity: brush.Opacity
  }) : brush
  return styleFromResolvedBrush(material)
}

export const useAcrylicBrushTheme = (instance: ComponentInternalInstance | null = getCurrentInstance()) => {
  // All material hosts share one policy observer and release it with their visual tree.
  onMounted(connectHost)
  onBeforeUnmount(disconnectHost)
  // Preserve injected Vue scopes and fall back to the control's actual DOM
  // ancestry, not the page root. Don't write into Vue's shared provides object.
  if (instance && !inheritedBrushThemes.has(instance)) {
    const inherited = inject<unknown>(xamlThemeKey, null)
    const legacy = inject<unknown>('winuiTheme', null)
    const anchor = ref<Element | null>(null)
    const readAnchor = () => {
      const node = instance.vnode.el
      anchor.value = node?.nodeType === 1 ? node.parentElement : node?.parentElement ?? null
    }
    onMounted(readAnchor)
    onUpdated(readAnchor)
    const dom = useThemeAt(() => anchor.value)
    inheritedBrushThemes.set(instance, computed(() =>
      normalizeWinUITheme(isRef(inherited) ? inherited.value : inherited) ??
      normalizeWinUITheme(isRef(legacy) ? legacy.value : legacy) ?? dom.value))
    onBeforeUnmount(() => inheritedBrushThemes.delete(instance))
  }
}

export const useAcrylicBrushStyle = (value: unknown | (() => unknown), instance: ComponentInternalInstance | null = getCurrentInstance(), resolver: typeof resolveBrushStyle = resolveBrushStyle) => {
  useAcrylicBrushTheme(instance)
  return computed(() => resolver(typeof value === 'function' ? value() : value, instance))
}

export { isAcrylicResource }
