import { defineComponent, reactive, ref, shallowReactive } from 'vue'
import { clampOpacity, cssColor } from './brushCore'

export const RevealBrushState = { Normal: 'Normal', PointerOver: 'PointerOver', Pressed: 'Pressed' } as const
export type RevealBrushState = keyof typeof RevealBrushState
type BrushKind = 'RevealBackgroundBrush' | 'RevealBorderBrush'
export interface RevealBrushValue {
  readonly __xamlBrush: BrushKind
  Color: string
  TargetTheme: 'Light' | 'Dark'
  FallbackColor: string
  AlwaysUseFallback: boolean
  Opacity: number
}

const enabled = ref(true)
const states = shallowReactive(new WeakMap<HTMLElement, RevealBrushState>())
type Target = HTMLElement | { Element?: HTMLElement | null }
const element = (target: Target) => 'Element' in target ? target.Element : target as HTMLElement
export const RevealBrush = {
  /** Web policy switch in addition to the host's UISettings material policy. */
  get IsEnabled() { return enabled.value },
  set IsEnabled(value: boolean) { enabled.value = value },
  SetState(target: Target, state: RevealBrushState) {
    const root = element(target)
    if (root) states.set(root, state)
  },
  GetState(target: Target): RevealBrushState {
    const root = element(target)
    return root && (states.get(root) ?? root.dataset.revealState as RevealBrushState) || 'Normal'
  }
}
export const attachedRevealState = (root: HTMLElement) => states.get(root)

function brushComponent(kind: BrushKind) {
  function create(read: (name: string) => unknown) {
    const overrides = reactive<Partial<RevealBrushValue>>({})
    return {
      __xamlBrush: kind,
      get Color() { return overrides.Color ?? String(read('Color') ?? 'Transparent') },
      set Color(value: string) { overrides.Color = value },
      get FallbackColor() { return overrides.FallbackColor ?? String(read('FallbackColor') ?? 'Transparent') },
      set FallbackColor(value: string) { overrides.FallbackColor = value },
      get TargetTheme() { return overrides.TargetTheme ?? (read('TargetTheme') === 'Dark' ? 'Dark' : 'Light') },
      set TargetTheme(value: 'Light' | 'Dark') { overrides.TargetTheme = value },
      get AlwaysUseFallback() { return overrides.AlwaysUseFallback ?? /^true$/i.test(String(read('AlwaysUseFallback'))) },
      set AlwaysUseFallback(value: boolean) { overrides.AlwaysUseFallback = value },
      get Opacity() { return clampOpacity(overrides.Opacity ?? read('Opacity')) },
      set Opacity(value: number) { overrides.Opacity = value },
      toString() { return cssColor(this.FallbackColor) }
    } satisfies RevealBrushValue & { toString(): string }
  }
  return defineComponent({
    name: kind, __xamlBrush: true, __createXamlResource: create, inheritAttrs: false,
    setup(_, { attrs, expose }) { expose(create(key => attrs[key])); return () => null }
  })
}
export const RevealBackgroundBrush = brushComponent('RevealBackgroundBrush')
export const RevealBorderBrush = brushComponent('RevealBorderBrush')
export function isRevealBrush(value: unknown): value is RevealBrushValue {
  const kind = (value as RevealBrushValue | undefined)?.__xamlBrush
  return kind === 'RevealBackgroundBrush' || kind === 'RevealBorderBrush'
}

// The theme is selected at the painted element (including RequestedTheme scopes).
// Values come from Windows SDK 26100 Generic.xaml's Light and Default dictionaries.
const palette: Record<string, string> = {
  BaseHigh: 'var(--reveal-high)', BaseMediumHigh: 'var(--reveal-medium-high)',
  BaseMedium: 'var(--reveal-medium)', BaseMediumLow: 'var(--reveal-medium-low)',
  BaseLow: 'var(--reveal-low)', ListLow: 'var(--reveal-list-low)', ListMedium: 'var(--reveal-low)',
  Accent: 'var(--AccentFillColorDefaultBrush)',
  Accent2: 'var(--AccentFillColorSecondaryBrush)', Accent3: 'var(--AccentFillColorTertiaryBrush)',
  Transparent: 'transparent'
}
const fallback: Record<string, string> = {
  BaseHigh: '100%', BaseMediumHigh: '80%', BaseMedium: '60%', BaseMediumLow: '40%',
  BaseLow: '20%', ListLow: '9.8%', ListMedium: '20%'
}
const systemColor = (name: string) => fallback[name]
  ? `color-mix(in srgb, var(--reveal-ink) ${fallback[name]}, transparent)` : palette[name]
const cache = new Map<string, RevealBrushValue>()
const systemBrushes = new WeakSet<RevealBrushValue>()
function systemBrush(kind: BrushKind, base: string, solid: string) {
  const key = [kind, base, solid].join('/')
  if (!cache.has(key)) {
    const Color = palette[base], FallbackColor = systemColor(solid)
    if (!Color || !FallbackColor) return
    cache.set(key, Object.freeze({
      __xamlBrush: kind, Color, FallbackColor, TargetTheme: 'Light' as const,
      AlwaysUseFallback: false, Opacity: 1, toString: () => FallbackColor
    }))
    systemBrushes.add(cache.get(key)!)
  }
  return cache.get(key)
}
export const isSystemRevealBrush = (brush: RevealBrushValue) => systemBrushes.has(brush)
export function resolveRevealResource(name: string) {
  if (!name.includes('Reveal')) return
  const color = /^SystemReveal(\w+)Color$/.exec(name)
  if (color) return palette[color[1]!]
  const system = /^SystemControl(?:HighlightAlt|Highlight|Background|Foreground)?(\w*?)Reveal(\w*?)(Background|Border)Brush$/.exec(name)
  if (system) {
    const solid = system[1] || 'Transparent'
    return systemBrush(system[3] === 'Border' ? 'RevealBorderBrush' : 'RevealBackgroundBrush', system[2] || solid, solid)
  }
  const match = /^(AppBarEllipsisButton|AppBarToggleButton|AppBarButton|ToggleButton|Button|RepeatButton|DropDownButton)Reveal(Background|BorderBrush|BorderThemeThickness)(?:HighLightOverlay)?(Checked|Indeterminate)?(PointerOver|Pressed|Disabled)?$/.exec(name)
  if (!match) return
  const appBar = match[1]!.startsWith('AppBar')
  const checked = match[3] === 'Checked'
  const over = match[4] === 'PointerOver', down = match[4] === 'Pressed'
  if(match[1]==='AppBarEllipsisButton'){
    if(match[2]==='BorderThemeThickness')return 1
    if(match[4]==='Disabled')return 'transparent'
    if(match[2]==='BorderBrush')return systemBrush('RevealBorderBrush','Transparent','Transparent')
    const tone=down?'ListMedium':over?'ListLow':'Transparent'
    return systemBrush('RevealBackgroundBrush',tone,tone)
  }
  if (match[2] === 'BorderThemeThickness') return appBar ? 1 : 2
  if (match[2] === 'BorderBrush') {
    if (match[4] === 'Disabled') return 'transparent'
    const normal = over && !appBar ? 'BaseMediumLow' : 'Transparent'
    return systemBrush('RevealBorderBrush', over && match[1] === 'AppBarButton' ? 'ListLow' : normal, normal)
  }
  if (match[4] === 'Disabled') return appBar ? 'transparent' : systemColor(checked ? 'BaseMediumLow' : 'BaseLow')
  const base = checked ? down ? 'Accent3' : over ? 'Accent2' : 'Accent' : appBar ? (over || down ? 'ListLow' : 'Transparent') : 'BaseLow'
  return systemBrush('RevealBackgroundBrush', base, checked ? base : down ? (appBar ? 'ListMedium' : 'BaseMediumLow') : base)
}
