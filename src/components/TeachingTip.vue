<template>
  <span ref="hostRef" class="teaching-tip-host" aria-hidden="true" />
  <Teleport :to="nativeSurfaceBody || 'body'">
    <div
      v-if="isVisible && IsLightDismissEnabled"
      :data-winui-app-surface="nativeSurface" class="teaching-tip-light-dismiss-indicator"
      :style="lightDismissStyle"
      v-bind="lightDismissEvents"
      aria-hidden="true"
      @pointerdown.prevent.stop="OnLightDismissPointerDown" />
    <section
      ref="tipRef"
      :data-winui-app-surface="nativeSurface" class="teaching-tip-root"
      :class="[themeClass, `tail-${tailSide}`, `hero-${effectiveHeroPlacement.toLowerCase()}`, { 'teaching-tip-container': isVisible, 'is-light-dismiss': IsLightDismissEnabled }]"
      :style="containerStyle"
      role="dialog"
      :aria-label="automationName || String(Title || '') || undefined"
      :aria-modal="IsLightDismissEnabled || undefined"
      :aria-hidden="!isVisible || undefined"
      :inert="!isVisible"
      tabindex="-1">
      <svg class="teaching-tip-clip-resource" aria-hidden="true">
        <defs><clipPath :id="materialClipId" clipPathUnits="userSpaceOnUse">
          <rect :x="materialGeometry.x" :y="materialGeometry.y" :width="materialGeometry.width" :height="materialGeometry.height" :rx="materialGeometry.radius" />
          <polygon v-if="hasVisibleTail" class="teaching-tip-tail-polygon" :points="materialTailPoints" />
        </clipPath>
        <clipPath :id="shadowClipId" clipPathUnits="userSpaceOnUse">
          <path :d="shadowOutsidePath" clip-rule="evenodd" />
        </clipPath></defs>
      </svg>
      <div class="teaching-tip-shadow-layer" :style="{ clipPath: 'url(#' + shadowClipId + ')' }" aria-hidden="true">
        <div class="teaching-tip-shadow-caster" :style="shadowCasterStyle" v-theme-shadow="{ Shadow: ContentShadow, Translation: '0,0,32', CornerRadius: materialGeometry.radius }" />
      </div>
      <div class="teaching-tip-material" :style="[materialStyle, { clipPath: 'url(#' + materialClipId + ')' }]" v-acrylic-brush.host-backdrop="materialStyle" aria-hidden="true" />
      <Grid class="teaching-tip-layout-root">
        <Grid.ColumnDefinitions>
          <ColumnDefinition Width="{StaticResource TeachingTipTailShortSideLength}" />
          <ColumnDefinition Width="{StaticResource TeachingTipTailMargin}" />
          <ColumnDefinition Width="*" />
          <ColumnDefinition Width="{StaticResource TeachingTipTailMargin}" />
          <ColumnDefinition Width="{StaticResource TeachingTipTailShortSideLength}" />
        </Grid.ColumnDefinitions>
        <Grid.RowDefinitions>
          <RowDefinition Height="{StaticResource TeachingTipTailShortSideLength}" />
          <RowDefinition Height="{StaticResource TeachingTipTailMargin}" />
          <RowDefinition Height="*" />
          <RowDefinition Height="{StaticResource TeachingTipTailMargin}" />
          <RowDefinition Height="{StaticResource TeachingTipTailShortSideLength}" />
        </Grid.RowDefinitions>
        <Grid class="teaching-tip-tail-occlusion-grid" Grid.RowSpan="5" Grid.ColumnSpan="5">
          <Grid.ColumnDefinitions>
            <ColumnDefinition Width="{StaticResource TeachingTipTailShortSideLength}" />
            <ColumnDefinition Width="{StaticResource TeachingTipTailMargin}" />
            <ColumnDefinition Width="*" />
            <ColumnDefinition Width="{StaticResource TeachingTipTailMargin}" />
            <ColumnDefinition Width="{StaticResource TeachingTipTailShortSideLength}" />
          </Grid.ColumnDefinitions>
          <Grid.RowDefinitions>
            <RowDefinition Height="{StaticResource TeachingTipTailShortSideLength}" />
            <RowDefinition Height="{StaticResource TeachingTipTailMargin}" />
            <RowDefinition Height="*" />
            <RowDefinition Height="{StaticResource TeachingTipTailMargin}" />
            <RowDefinition Height="{StaticResource TeachingTipTailShortSideLength}" />
          </Grid.RowDefinitions>
        <Grid class="teaching-tip-content-root-grid" Grid.Row="1" Grid.Column="1" Grid.RowSpan="3" Grid.ColumnSpan="3" Background="Transparent" BorderBrush="Transparent" BorderThickness="{x:Bind TipBorderThickness}" CornerRadius="{x:Bind TipCornerRadius}">
          <Grid.RowDefinitions>
            <RowDefinition Height="Auto" />
            <RowDefinition Height="*" />
            <RowDefinition Height="Auto" />
          </Grid.RowDefinitions>
          <Border class="teaching-tip-hero-content-border" Visibility="{x:Bind HeroVisibility}" Grid.Row="{x:Bind HeroRow}" CornerRadius="{x:Bind HeroCornerRadius}">
            <HeroContentOutlet />
          </Border>
          <Grid class="teaching-tip-non-hero-content-root-grid" Grid.Row="1">
            <ScrollViewer class="teaching-tip-scroll-viewer" VerticalScrollBarVisibility="Auto">
              <StackPanel Margin="{StaticResource TeachingTipContentMargin}">
                <Grid>
                  <Grid.ColumnDefinitions>
                    <ColumnDefinition Width="Auto" />
                    <ColumnDefinition Width="*" />
                  </Grid.ColumnDefinitions>
                  <Border class="teaching-tip-icon-presenter" Visibility="{x:Bind IconVisibility}" Grid.Column="0" Margin="{StaticResource TeachingTipIconPresenterMarginWithIcon}">
                    <IconSourceOutlet />
                  </Border>
                  <StackPanel Grid.Column="1" Margin="{x:Bind TitlesMargin}">
                    <TextBlock class="teaching-tip-title" Visibility="{x:Bind TitleVisibility}" Text="{x:Bind TeachingTipTitleValue}" TextWrapping="WrapWholeWords" FontWeight="SemiBold" />
                    <TextBlock class="teaching-tip-subtitle" Visibility="{x:Bind SubtitleVisibility}" Text="{x:Bind TeachingTipSubtitleValue}" TextWrapping="WrapWholeWords" />
                  </StackPanel>
                </Grid>
                <Border class="teaching-tip-main-content-presenter" Visibility="{x:Bind ContentVisibility}" Margin="{StaticResource TeachingTipMainContentPresentMargin}">
                  <ContentOutlet />
                </Border>
                <Grid class="teaching-tip-buttons-grid">
                  <Grid.ColumnDefinitions>
                    <ColumnDefinition Width="*" />
                    <ColumnDefinition Width="*" />
                  </Grid.ColumnDefinitions>
                  <Button class="teaching-tip-action-button" Visibility="{x:Bind ActionVisibility}" HorizontalAlignment="Stretch" Style="{x:Bind ActionStyle}" Grid.ColumnSpan="{x:Bind ActionSpan}" Margin="{x:Bind ActionMargin}" Click="OnActionButtonClick">
                    <ActionContentOutlet />
                  </Button>
                  <Button class="teaching-tip-close-button" Visibility="{x:Bind CloseVisibility}" HorizontalAlignment="Stretch" Style="{x:Bind CloseStyle}" Grid.Column="{x:Bind CloseColumn}" Grid.ColumnSpan="{x:Bind CloseSpan}" Margin="{x:Bind CloseMargin}" Click="OnCloseButtonClick">
                    <CloseContentOutlet />
                  </Button>
                </Grid>
              </StackPanel>
            </ScrollViewer>
            <Button
              class="teaching-tip-alternate-close-button"
              Visibility="{x:Bind AlternateCloseVisibility}"
              Style="SubtleButtonStyle"
              Width="{ThemeResource TeachingTipAlternateCloseButtonSize}"
              Height="{ThemeResource TeachingTipAlternateCloseButtonSize}"
              Padding="4"
              Margin="0"
              BorderThickness="{ThemeResource TeachingTipAlternateCloseButtonBorderThickness}"
              CornerRadius="{ThemeResource ControlCornerRadius}"
              FocusVisualMargin="-3"
              HorizontalAlignment="Right"
              VerticalAlignment="Top"
              Content="&#xE711;"
              FontFamily="{ThemeResource SymbolThemeFontFamily}"
              FontSize="{ThemeResource TeachingTipAlternateCloseButtonGlyphSize}"
              AutomationProperties.Name="{x:Bind AlternateCloseButtonLabel}"
              ToolTipService.ToolTip="{x:Bind AlternateCloseButtonLabel}"
              Click="OnCloseButtonClick" />
          </Grid>
        </Grid>
        </Grid>
      </Grid>
      <svg class="teaching-tip-outline" aria-hidden="true">
        <g :clip-path="'url(#' + materialClipId + ')'">
          <path v-for="(segment, index) in outlineStrokes" :key="index" class="teaching-tip-outline-stroke" :d="segment.d" :stroke-width="segment.width * 2" />
          <path class="teaching-tip-top-highlight" :d="topHighlightPath" />
        </g>
      </svg>
    </section>
  </Teleport>
</template>

<script lang="ts">
import { TeachingTipContent, TeachingTipHeroContent, TeachingTipIconSource, TeachingTipActionButtonContent, TeachingTipCloseButtonContent } from './TeachingTipProperties'

export default {
  HeroContent: TeachingTipHeroContent,
  Content: TeachingTipContent,
  IconSource: TeachingTipIconSource,
  ActionButtonContent: TeachingTipActionButtonContent,
  CloseButtonContent: TeachingTipCloseButtonContent
}
</script>

<script setup lang="ts">
import { useNativeAppSurface, nativeAppSurfaceDocument } from './nativeAppInteraction'
const nativeSurface=useNativeAppSurface()
const nativeSurfaceBody=nativeAppSurfaceDocument(nativeSurface)?.body
import { focusElementWithInput, getFocusOpeningInput } from './focusInput'
import { useScopedPopupTheme } from './actualTheme'
import { xamlThemeKey } from './brushCore'
import { computed, defineComponent, Fragment, getCurrentInstance, h, inject, isVNode, nextTick, onBeforeUnmount, onMounted, provide, proxyRefs, ref, shallowReactive, unref, useAttrs, useId, useSlots, watch, type VNode } from 'vue'
import Border from './Border.vue'
import Button from './Button.vue'
import ColumnDefinition from './ColumnDefinition.vue'
import Grid from './Grid.vue'
import RowDefinition from './RowDefinition.vue'
import ScrollViewer from './ScrollViewer.vue'
import StackPanel from './StackPanel.vue'
import SymbolIcon from './SymbolIcon.vue'
import TextBlock from './TextBlock.vue'
import { useI18n } from './i18n/index'
import { getTeachingTipProperty, type TeachingTipPropertyName } from './TeachingTipProperties'
import { normalizeXamlNodes, resolveXamlHandler, resolveXamlValue, updateXamlBinding, xamlScopeKey } from './xamlRuntime'
import { popupBoundsFor, resolvePopupElement, fitPopupPosition } from './popupRuntime'
import { teachingTipPlacement, teachingTipTailSide, teachingTipThickness, type TeachingTipPlacement } from './teachingTipPlacement'
import { createThemeShadow } from './themeShadowRuntime'
import { vThemeShadow } from './themeShadowVisual'
import { useAcrylicBrushStyle } from './AcrylicBrush'
import { vAcrylicBrush } from './acrylicBrushVisual'

defineOptions({ name: 'TeachingTip', inheritAttrs: false })
const props = defineProps({
  IsOpen: { type: [Boolean, String], default: undefined }, Target: { type: [Object, String], default: null },
  Title: { type: String, default: '' }, Subtitle: { type: String, default: '' },
  Content: { type: [String, Number, Object], default: null }, HeroContent: { type: [String, Number, Object], default: null },
  ActionButtonContent: { type: [String, Number, Object], default: null }, CloseButtonContent: { type: [String, Number, Object], default: null },
  ActionButtonStyle: { type: [String, Object], default: '{ThemeResource DefaultButtonStyle}' },
  CloseButtonStyle: { type: [String, Object], default: '{ThemeResource DefaultButtonStyle}' },
  ActionButtonCommand: { type: [Function, Object, String], default: null }, ActionButtonCommandParameter: { default: null },
  CloseButtonCommand: { type: [Function, Object, String], default: null }, CloseButtonCommandParameter: { default: null },
  IconSource: { type: [String, Object], default: null }, TailVisibility: { type: String, default: 'Auto' },
  PreferredPlacement: { type: String, default: 'Auto' }, PlacementMargin: { type: [String, Number, Object], default: 0 },
  ShouldConstrainToRootBounds: { type: [Boolean, String], default: true }, IsLightDismissEnabled: { type: [Boolean, String], default: false },
  HeroContentPlacement: { type: String, default: 'Auto' }, RequestedTheme: { type: String, default: 'Default' },
  Width: { type: [String, Number], default: '' }, MinWidth: { type: [String, Number], default: '' }, MaxWidth: { type: [String, Number], default: '' },
  Background: { type: [String, Object], default: '{ThemeResource TeachingTipBackgroundBrush}' },
  Foreground: { type: String, default: '{ThemeResource TeachingTipForegroundBrush}' },
  BorderBrush: { type: String, default: '{ThemeResource TeachingTipBorderBrush}' },
  BorderThickness: { type: [String, Number], default: 1 }, CornerRadius: { type: [String, Number], default: '{ThemeResource OverlayCornerRadius}' }
})
type CloseReason = 'CloseButton' | 'LightDismiss' | 'Programmatic'
const emit = defineEmits(['update:IsOpen', 'ActionButtonClick', 'CloseButtonClick', 'Closing', 'Closed', 'Opened'])
const instance = getCurrentInstance()
const attrs = useAttrs()
const slots = useSlots()
const { t } = useI18n()
const hostRef = ref<HTMLElement | null>(null)
const tipRef = ref<HTMLElement | null>(null)
const localIsOpen = ref(false)
const isVisible = ref(false)
// TeachingTip::EstablishShadows attaches to ContentRootGrid; its tail shadow is debug-only.
const contentShadow = createThemeShadow()
const ContentShadow = computed(() => isVisible.value ? contentShadow : null)
const positioned = ref(false)
const position = ref({ left: 0, top: 0, tailX: 160, tailY: 40 })
const sizeLimit = ref({ width: 336, minWidth: 320, height: 520, explicitWidth: 0 })
const materialClipId = 'win-teaching-tip-material-' + useId()
const shadowClipId = 'win-teaching-tip-shadow-' + useId()
const materialGeometry = ref({ x: 8, y: 8, width: 304, height: 24, radius: 8, tail: 8, tailMargin: 10, borders: [1, 1, 1, 1] })
const rootBounds = ref({ left: 0, top: 0, width: 0, height: 0 })
const actualPlacement = ref<TeachingTipPlacement>('Bottom')
const resolve = (value: unknown) => resolveXamlValue(value, instance)
const propertyOverrides = shallowReactive<Record<string, unknown>>({})
const propertyValue = (name: keyof typeof props) => propertyOverrides[name] !== undefined ? propertyOverrides[name] : resolve(props[name])
const dependencyProperty = (name: keyof typeof props) => {
  watch(() => resolve(props[name]), () => { delete propertyOverrides[name] })
  return computed({ get: () => propertyValue(name), set: value => { propertyOverrides[name] = value; updateXamlBinding(props[name], value, instance) } })
}
const boolean = (value: unknown) => resolve(value) === true || resolve(value) === 'True'
const IsLightDismissEnabled = computed(() => boolean(propertyValue('IsLightDismissEnabled')))
const requestedOpen = localIsOpen
watch(() => resolve(props.IsOpen), value => { if (value !== undefined) localIsOpen.value = value === true || value === 'True' }, { immediate: true })
const Target = dependencyProperty('Target')
const Title = dependencyProperty('Title')
const Subtitle = dependencyProperty('Subtitle')
const TeachingTipTitleValue = Title
const TeachingTipSubtitleValue = Subtitle
const AlternateCloseButtonLabel = computed(() => t('TeachingTipAlternateCloseButtonName'))
const automationName = computed(() => String(resolve(attrs['AutomationProperties.Name']) ?? ''))
const theme = useScopedPopupTheme(() => targetElement() ?? hostRef.value, () => propertyValue('RequestedTheme'))
provide(xamlThemeKey, theme)
provide('winuiTheme', theme)
const themeClass = computed(() => theme.value ? 'win-theme-scope theme-' + theme.value : 'win-theme-scope')
const propertyNodes = computed(() => {
  const result: Record<TeachingTipPropertyName, VNode[]> = { heroContent: [], content: [], iconSource: [], actionButtonContent: [], closeButtonContent: [] }
  const content: VNode[] = []
  const collect = (nodes: VNode[]) => {
    for (const node of nodes) {
      if (node.type === Fragment && Array.isArray(node.children)) { collect(node.children as VNode[]); continue }
      const property = getTeachingTipProperty(node)
      if (!property) { content.push(node); continue }
      const slot = (node.children as { default?: () => VNode[] } | null)?.default
      if (slot) result[property].push(...normalizeXamlNodes(slot(), instance))
    }
  }
  collect(slots.default?.() ?? [])
  if (!result.content.length) result.content = normalizeXamlNodes(content, instance)
  return result
})
const hasValue = (name: TeachingTipPropertyName, value: unknown) => propertyNodes.value[name].length > 0 || value !== null && value !== undefined && value !== ''
const hasHeroContent = computed(() => hasValue('heroContent', propertyValue('HeroContent')))
const hasContent = computed(() => hasValue('content', propertyValue('Content')))
const hasIconSource = computed(() => hasValue('iconSource', propertyValue('IconSource')))
const hasActionButton = computed(() => hasValue('actionButtonContent', propertyValue('ActionButtonContent')))
const hasCloseButton = computed(() => hasValue('closeButtonContent', propertyValue('CloseButtonContent')))
const ShowAlternateCloseButton = computed(() => !hasCloseButton.value && !IsLightDismissEnabled.value)
const HeroVisibility = computed(() => hasHeroContent.value ? 'Visible' : 'Collapsed')
const IconVisibility = computed(() => hasIconSource.value ? 'Visible' : 'Collapsed')
const TitleVisibility = computed(() => Title.value ? 'Visible' : 'Collapsed')
const SubtitleVisibility = computed(() => Subtitle.value ? 'Visible' : 'Collapsed')
const ContentVisibility = computed(() => hasContent.value ? 'Visible' : 'Collapsed')
const ActionVisibility = computed(() => hasActionButton.value ? 'Visible' : 'Collapsed')
const CloseVisibility = computed(() => hasCloseButton.value ? 'Visible' : 'Collapsed')
const AlternateCloseVisibility = computed(() => ShowAlternateCloseButton.value ? 'Visible' : 'Collapsed')
const effectiveHeroPlacement = computed(() => {
  const preferred = propertyValue('HeroContentPlacement')
  if (preferred === 'Top' || preferred === 'Bottom') return preferred
  if (!hasVisibleTail.value) return 'Top'
  return ['Bottom', 'BottomLeft', 'BottomRight', 'LeftBottom', 'RightBottom'].includes(actualPlacement.value) ? 'Bottom' : 'Top'
})
const HeroRow = computed(() => effectiveHeroPlacement.value === 'Top' ? 0 : 2)
const HeroCornerRadius = computed(() => effectiveHeroPlacement.value === 'Top' ? 'var(--OverlayCornerRadius) var(--OverlayCornerRadius) 0 0' : '0 0 var(--OverlayCornerRadius) var(--OverlayCornerRadius)')
const TitlesMargin = computed(() => resolve(ShowAlternateCloseButton.value ? '{StaticResource TeachingTipTitleStackPanelMarginWithHeaderCloseButton}' : '{StaticResource TeachingTipTitleStackPanelMarginWithFooterCloseButton}'))
const ActionMargin = computed(() => resolve(hasCloseButton.value ? '{ThemeResource TeachingTipLeftButtonMargin}' : '{ThemeResource TeachingTipButtonPanelMargin}'))
const CloseMargin = computed(() => resolve(hasActionButton.value ? '{ThemeResource TeachingTipRightButtonMargin}' : '{ThemeResource TeachingTipButtonPanelMargin}'))
const ActionSpan = computed(() => hasCloseButton.value ? 1 : 2)
const CloseSpan = computed(() => hasActionButton.value ? 1 : 2)
const CloseColumn = computed(() => hasActionButton.value ? 1 : 0)
const ActionStyle = computed(() => propertyValue('ActionButtonStyle'))
const CloseStyle = computed(() => propertyValue('CloseButtonStyle'))
const TipBackground = computed(() => IsLightDismissEnabled.value ? '{ThemeResource TeachingTipTransientBackground}' : propertyValue('Background'))
const materialStyle = useAcrylicBrushStyle(() => TipBackground.value, instance)
const TipBorderBrush = computed(() => propertyValue('BorderBrush'))
const TipBorderThickness = computed(() => propertyValue('BorderThickness'))
const TipCornerRadius = computed(() => propertyValue('CornerRadius'))
const hasVisibleTail = computed(() => propertyValue('TailVisibility') !== 'Collapsed' && (Boolean(targetElement()) || propertyValue('TailVisibility') === 'Visible'))
const tailSide = computed(() => hasVisibleTail.value ? teachingTipTailSide(actualPlacement.value) : 'none')
function points(values: number[][]) { return values.map(pair => pair.join(',')).join(' ') }
const tailCenter = computed(() => {
  const { x, y, width, height, radius, tailMargin } = materialGeometry.value
  const clamp = (value: number, start: number, length: number) => {
    const margin = Math.min(length / 2, radius + tailMargin)
    return Math.max(start + margin, Math.min(start + length - margin, value))
  }
  return { x: clamp(position.value.tailX, x, width), y: clamp(position.value.tailY, y, height) }
})
const materialTailPoints = computed(() => {
  const { x, y, width, height, tail: d, tailMargin: m } = materialGeometry.value
  const { x: px, y: py } = tailCenter.value
  const right = x + width, bottom = y + height
  // Body and tail share a single clipped sampling surface. The 1px overlap
  // removes an antialiasing seam without sampling the card's own tint.
  switch (tailSide.value) {
    case 'top': return points([[px-m,y+1],[px,y-d],[px+m,y+1]])
    case 'bottom': return points([[px-m,bottom-1],[px,bottom+d],[px+m,bottom-1]])
    case 'left': return points([[x+1,py-m],[x-d,py],[x+1,py+m]])
    case 'right': return points([[right-1,py-m],[right+d,py],[right-1,py+m]])
    default: return ''
  }
})
// One perimeter for the rounded body and tail. A full CSS rectangle border
// would cross the tail base, and a separate half-outside SVG stroke produces
// a different apparent thickness. Render the whole stroke inside the shared
// material silhouette; keep transparent layout borders for content sizing.
const outlineGeometry = computed(() => {
  const { x, y, width, height, radius, tail: d, tailMargin: m } = materialGeometry.value
  const R = x + width, B = y + height, r = Math.min(radius, width / 2, height / 2)
  const { x: px, y: py } = tailCenter.value
  const side = tailSide.value
  const top = side === 'top' ? `L ${px-m} ${y} L ${px} ${y-d} L ${px+m} ${y} ` : ''
  const right = side === 'right' ? `L ${R} ${py-m} L ${R+d} ${py} L ${R} ${py+m} ` : ''
  const bottom = side === 'bottom' ? `L ${px+m} ${B} L ${px} ${B+d} L ${px-m} ${B} ` : ''
  const left = side === 'left' ? `L ${x} ${py+m} L ${x-d} ${py} L ${x} ${py-m} ` : ''
  const arc = (toX: number, toY: number) => r > 0 ? `A ${r} ${r} 0 0 1 ${toX} ${toY}` : `L ${toX} ${toY}`
  const begins = [`M ${x+r} ${y}`, `M ${R} ${y+r}`, `M ${R-r} ${B}`, `M ${x} ${B-r}`]
  const edges = [`${top}H ${R-r} ${arc(R,y+r)}`, `${right}V ${B-r} ${arc(R-r,B)}`, `${bottom}H ${x+r} ${arc(x,B-r)}`, `${left}V ${y+r} ${arc(x+r,y)}`]
  return { path: `${begins[0]} ${edges.join(' ')} Z`, sides: edges.map((edge, i) => `${begins[i]} ${edge}`) }
})
const outlineStrokes = computed(() => {
  const widths = materialGeometry.value.borders
  if (widths.every(width => width === widths[0])) return [{ d: outlineGeometry.value.path, width: widths[0] }]
  return outlineGeometry.value.sides.map((d, i) => ({ d, width: widths[i] }))
})
const topHighlightPath = computed(() => {
  const { x, y, width, radius, tailMargin: m, borders } = materialGeometry.value
  const left = x + radius, right = x + width - radius, lineY = y + borders[0] + .5
  if (tailSide.value !== 'top') return `M ${left} ${lineY} H ${right}`
  const px = tailCenter.value.x
  return `M ${left} ${lineY} H ${Math.max(left, px-m)} M ${Math.min(right, px+m)} ${lineY} H ${right}`
})
const shadowOutsidePath = computed(() => {
  const { x, y, width, height } = materialGeometry.value
  return `M -256 -256 H ${x+width+256} V ${y+height+256} H -256 Z ${outlineGeometry.value.path}`
})
const shadowCasterStyle = computed(() => {
  const { x, y, width, height, radius } = materialGeometry.value
  return { left: `${x}px`, top: `${y}px`, width: `${width}px`, height: `${height}px`, borderRadius: `${radius}px` }
})
type TipPaint = import('vue').CSSProperties[`--${string}`]
const containerStyle = computed<import('vue').CSSProperties>(() => ({
  display: isVisible.value ? undefined : 'none',
  left: `${position.value.left}px`, top: `${position.value.top}px`, visibility: positioned.value ? 'visible' as const : 'hidden' as const,
  width: sizeLimit.value.explicitWidth ? sizeLimit.value.explicitWidth + 'px' : undefined,
  '--teaching-tip-min-width': sizeLimit.value.minWidth + 'px',
  '--teaching-tip-tail-depth': materialGeometry.value.tail + 'px',
  '--teaching-tip-tail-diameter': (2 * materialGeometry.value.tailMargin) + 'px',
  '--teaching-tip-body-left': materialGeometry.value.x + 'px',
  '--teaching-tip-body-top': materialGeometry.value.y + 'px',
  '--teaching-tip-body-right': (materialGeometry.value.x + materialGeometry.value.width) + 'px',
  '--teaching-tip-body-bottom': (materialGeometry.value.y + materialGeometry.value.height) + 'px',
  '--teaching-tip-width': `${sizeLimit.value.width}px`, '--teaching-tip-height': `${sizeLimit.value.height}px`,
  '--teaching-tip-tail-x': `${position.value.tailX}px`, '--teaching-tip-tail-y': `${position.value.tailY}px`,
  '--teaching-tip-foreground': propertyValue('Foreground') as TipPaint, '--teaching-tip-border': propertyValue('BorderBrush') as TipPaint,
  '--teaching-tip-radius': typeof propertyValue('CornerRadius') === 'number' ? `${propertyValue('CornerRadius')}px` : propertyValue('CornerRadius') as TipPaint,
  '--teaching-tip-border-width': `${Number(propertyValue('BorderThickness')) || 0}px`
}))
const lightDismissStyle = computed<import('vue').CSSProperties>(() => ({
  left: `${rootBounds.value.left}px`, top: `${rootBounds.value.top}px`,
  width: `${rootBounds.value.width}px`, height: `${rootBounds.value.height}px`,
  visibility: positioned.value ? 'visible' : 'hidden'
}))
const lightDismissEvents = { onClick: (event: MouseEvent) => { event.preventDefault(); event.stopPropagation() } }
const outlet = (name: TeachingTipPropertyName, value: () => unknown) => defineComponent({
  name: `TeachingTip${name}Presenter`,
  setup() { return () => {
    if (propertyNodes.value[name].length) return h(Fragment, propertyNodes.value[name])
    const content = resolve(value())
    if (isVNode(content)) return content
    if (name === 'iconSource' && content) {
      const source = content as { Symbol?: unknown, Foreground?: string }
      return h(SymbolIcon, { Symbol: String(source.Symbol ?? content), Foreground: source.Foreground })
    }
    return typeof content === 'string' || typeof content === 'number' ? h('span', { class: 'teaching-tip-presenter-text' }, String(content)) : null
  } }
})
const HeroContentOutlet = outlet('heroContent', () => propertyValue('HeroContent'))
const ContentOutlet = outlet('content', () => propertyValue('Content'))
const IconSourceOutlet = outlet('iconSource', () => propertyValue('IconSource'))
const ActionContentOutlet = outlet('actionButtonContent', () => propertyValue('ActionButtonContent'))
const CloseContentOutlet = outlet('closeButtonContent', () => propertyValue('CloseButtonContent'))
let animation: Animation | null = null
let animationTask: Promise<void> = Promise.resolve()
let closingTask: Promise<void> | null = null
let resizeObserver: ResizeObserver | null = null
let previouslyFocused: HTMLElement | null = null
let unmounted = false
let openGeneration = 0
let boundsHost: HTMLElement | null = null

function targetElement() {
  const resolved = resolvePopupElement(Target.value)
  if (resolved) return resolved
  const name = String(props.Target ?? '').match(/^\{x:Bind\s+([\w]+)(?:,.*)?\}$/)?.[1]
  return name ? hostRef.value?.closest('.example-display')?.querySelector<HTMLElement>(`[data-xaml-ref="${name}"]`) ?? null : null
}
function dispatch(name: 'ActionButtonClick' | 'CloseButtonClick' | 'Closing' | 'Closed' | 'Opened', args: unknown) {
  emit(name, publicApi, args)
  resolveXamlHandler(attrs[name], instance)?.(publicApi, args)
}
function setOpen(value: boolean) {
  localIsOpen.value = value
  updateXamlBinding(props.IsOpen, value, instance)
  emit('update:IsOpen', value)
}
const IsOpen = computed({ get: () => requestedOpen.value, set: setOpen })
function firstFocusable() {
  return [...(tipRef.value?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), [tabindex="0"]') ?? [])].find(element => element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden') ?? tipRef.value
}
async function updatePosition() {
  await nextTick()
  const tip = tipRef.value
  if (!tip || unmounted || !isVisible.value) return
  const target = targetElement()
  const bounds = popupBoundsFor(target ?? hostRef.value, boolean(propertyValue('ShouldConstrainToRootBounds')))
  rootBounds.value = bounds
  const resource = (name: string, fallback: number) => Number.parseFloat(getComputedStyle(tip).getPropertyValue(`--${name}`)) || fallback
  const dimension = (name: 'Width' | 'MinWidth' | 'MaxWidth') => {
    const value = propertyValue(name)
    if (typeof value !== 'number' && (typeof value !== 'string' || !/^[0-9]+(?:[.][0-9]+)?(?:px)?$/.test(value.trim()))) return 0
    return Math.max(0, Number.parseFloat(String(value)))
  }
  const requested = dimension('Width')
  const minimum = dimension('MinWidth') || (requested ? requested : resource('TeachingTipMinWidth', 320))
  const maximum = Math.min(dimension('MaxWidth') || resource('TeachingTipMaxWidth', 336), bounds.width)
  sizeLimit.value = { width: maximum, minWidth: Math.min(minimum, maximum),
    explicitWidth: requested ? Math.max(Math.min(minimum, maximum), Math.min(requested, maximum)) : 0,
    height: Math.min(resource('TeachingTipMaxHeight', 520), bounds.height) }
  await nextTick()
  const size = { width: tip.offsetWidth, height: tip.offsetHeight }
  const body = tip.querySelector<HTMLElement>('.teaching-tip-content-root-grid')
  const bodyBounds = body?.getBoundingClientRect(), tipBounds = tip.getBoundingClientRect()
  if (bodyBounds && tipBounds.width && tipBounds.height) {
    const scaleX = size.width / tipBounds.width, scaleY = size.height / tipBounds.height
    const bodyStyle = getComputedStyle(body!)
    materialGeometry.value = {
      x: (bodyBounds.left - tipBounds.left) * scaleX, y: (bodyBounds.top - tipBounds.top) * scaleY,
      width: bodyBounds.width * scaleX, height: bodyBounds.height * scaleY,
      radius: Number.parseFloat(bodyStyle.borderTopLeftRadius) || 0,
      borders: [bodyStyle.borderTopWidth, bodyStyle.borderRightWidth, bodyStyle.borderBottomWidth, bodyStyle.borderLeftWidth].map(value => Number.parseFloat(value) || 0),
      tail: resource('TeachingTipTailShortSideLength', 8), tailMargin: resource('TeachingTipTailMargin', 10)
    }
  }
  const result = teachingTipPlacement(target?.getBoundingClientRect() ?? null, size, bounds, String(propertyValue('PreferredPlacement')), teachingTipThickness(propertyValue('PlacementMargin')), String(propertyValue('HeroContentPlacement')), hasHeroContent.value, getComputedStyle(target ?? hostRef.value ?? document.documentElement).direction === 'rtl')
  actualPlacement.value = result.placement
  const constrained = boolean(propertyValue('ShouldConstrainToRootBounds')) ? fitPopupPosition(result, size, bounds) : result
  const rect = target?.getBoundingClientRect()
  position.value = {
    ...constrained,
    tailX: rect ? Math.max(28, Math.min(size.width - 28, rect.left + rect.width / 2 - constrained.left)) : size.width / 2,
    tailY: rect ? Math.max(28, Math.min(size.height - 28, rect.top + rect.height / 2 - constrained.top)) : size.height / 2
  }
  positioned.value = true

}
async function animate(open: boolean) {
  const element = tipRef.value
  if (!element) return
  animation?.cancel()
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !element.animate) return
  const side = tailSide.value
  element.style.transformOrigin = side === 'bottom' ? `${position.value.tailX}px 100%` : side === 'top' ? `${position.value.tailX}px 0` : side === 'left' ? `0 ${position.value.tailY}px` : side === 'right' ? `100% ${position.value.tailY}px` : '50% 50%'
  const shrink = `scale(${20 / element.offsetWidth}, ${20 / element.offsetHeight})`
  const current = element.animate(open ? [{ transform: 'scale(0.01)' }, { transform: 'scale(1)' }] : [{ transform: 'scale(1)' }, { transform: shrink }], {
    duration: open ? 300 : 200, easing: open ? 'cubic-bezier(0.1, 0.9, 0.2, 1)' : 'cubic-bezier(0.7, 0, 1, 0.5)', fill: 'both'
  })
  animation = current
  try { await current.finished } catch { return }
  if (animation === current) { current.cancel(); animation = null }
}
async function openTip() {
  const openingInput = getFocusOpeningInput()
  const generation = ++openGeneration
  const scrollX = window.scrollX
  const scrollY = window.scrollY
  if (closingTask) await closingTask
  if (unmounted || !requestedOpen.value || isVisible.value) return
  isVisible.value = true
  positioned.value = false
  animationTask = (async () => {
    await updatePosition()
    if (unmounted || generation !== openGeneration) return
    if (tipRef.value) resizeObserver?.observe(tipRef.value)
    if (IsLightDismissEnabled.value) {
      previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null
      focusElementWithInput(firstFocusable(),openingInput)
      window.scrollTo({ left: scrollX, top: scrollY, behavior: 'instant' })
    }
    await animate(true)
  })()
  await animationTask
  if (isVisible.value && requestedOpen.value && !unmounted) dispatch('Opened', {})
}
async function requestClose(reason: CloseReason = 'Programmatic') {
  if (!isVisible.value || closingTask) return closingTask
  setOpen(false)
  closingTask = (async () => {
    let pending = 0
    let eventDispatched = false
    let completeDeferrals!: () => void
    const deferrals = new Promise<void>(resolve => { completeDeferrals = resolve })
    const args = {
      Reason: reason, Cancel: false,
      GetDeferral() {
        pending += 1
        let completed = false
        return { Complete() { if (completed) return; completed = true; pending -= 1; if (eventDispatched && pending === 0) completeDeferrals() } }
      }
    }
    dispatch('Closing', args)
    eventDispatched = true
    if (pending === 0) completeDeferrals()
    await deferrals
    if (unmounted) return
    if (args.Cancel) { setOpen(true); return }
    // WinUI completes its expand batch before beginning a requested contract.
    await animationTask
    if (unmounted) return
    await animate(false)
    if (unmounted) return
    isVisible.value = false
    positioned.value = false
    dispatch('Closed', { Reason: reason })
    if (reason === 'CloseButton' || IsLightDismissEnabled.value) previouslyFocused?.focus({ preventScroll: true })
    previouslyFocused = null
  })()
  try { await closingTask } finally { closingTask = null }
  if (requestedOpen.value && !unmounted) void openTip()
}
function executeCommand(input: unknown, parameter: unknown) {
  const command = resolve(input) as { CanExecute?: (value: unknown) => boolean, Execute?: (value: unknown) => void } | ((value: unknown) => void) | null
  const value = resolve(parameter)
  if (typeof command === 'function') command(value)
  else if (command && (!command.CanExecute || command.CanExecute(value))) command.Execute?.(value)
}
function OnActionButtonClick() { executeCommand(propertyValue('ActionButtonCommand'), propertyValue('ActionButtonCommandParameter')); dispatch('ActionButtonClick', null) }
function OnCloseButtonClick() { executeCommand(propertyValue('CloseButtonCommand'), propertyValue('CloseButtonCommandParameter')); dispatch('CloseButtonClick', null); void requestClose('CloseButton') }
const exposedProperties = Object.fromEntries((Object.keys(props) as (keyof typeof props)[]).filter(name => !['IsOpen', 'Target', 'Title', 'Subtitle'].includes(name)).map(name => [name, dependencyProperty(name)]))
const api = { ...exposedProperties, IsOpen, Target, Title, Subtitle, Element: tipRef, TemplateSettings: computed(() => ({ IconElement: propertyValue('IconSource') })) }
const publicApi = proxyRefs(api)
provide(xamlScopeKey, { TeachingTipTitleValue, TeachingTipSubtitleValue, HeroVisibility, IconVisibility, TitleVisibility, SubtitleVisibility, ContentVisibility, ActionVisibility, CloseVisibility, AlternateCloseVisibility, TipBackground, TipBorderBrush, TipBorderThickness, TipCornerRadius, ContentShadow, HeroCornerRadius, HeroRow, TitlesMargin, ActionMargin, CloseMargin, ActionSpan, CloseSpan, CloseColumn, ActionStyle, CloseStyle, AlternateCloseButtonLabel, OnActionButtonClick, OnCloseButtonClick })
defineExpose(api)
watch(requestedOpen, open => { if (open) void openTip(); else void requestClose() }, { flush: 'post' })
watch(() => [Target.value, propertyValue('Width'), propertyValue('MinWidth'), propertyValue('MaxWidth'), propertyValue('BorderThickness'), propertyValue('CornerRadius'), propertyValue('PreferredPlacement'), propertyValue('PlacementMargin'), propertyValue('HeroContentPlacement'), propertyValue('TailVisibility'), Title.value, Subtitle.value, propertyNodes.value, hasActionButton.value, hasCloseButton.value], () => { if (isVisible.value) void updatePosition() })
function viewportChanged() { if (isVisible.value) void updatePosition() }
function pointerDown(event: PointerEvent) {
  if (!isVisible.value || !IsLightDismissEnabled.value || !(event.target instanceof Node) || tipRef.value?.contains(event.target)) return
  void requestClose('LightDismiss')
}
function OnLightDismissPointerDown() { void requestClose('LightDismiss') }
function keyDown(event: KeyboardEvent) {
  if (!isVisible.value) return
  if (event.key === 'Escape' && IsLightDismissEnabled.value) { event.preventDefault(); void requestClose('LightDismiss') }
  if (event.key === 'F6') {
    event.preventDefault()
    if (tipRef.value?.contains(document.activeElement)) previouslyFocused?.focus({ preventScroll: true })
    else {
      previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null
      firstFocusable()?.focus({ preventScroll: true })
    }
  }
}
onMounted(() => {
  boundsHost = hostRef.value?.closest<HTMLElement>('[data-xaml-root]') ?? null

  resizeObserver = new ResizeObserver(viewportChanged)
  if (boundsHost) resizeObserver.observe(boundsHost)
  if (targetElement()) resizeObserver.observe(targetElement()!)
  window.addEventListener('resize', viewportChanged)
  window.addEventListener('scroll', viewportChanged, true)
  document.addEventListener('pointerdown', pointerDown, true)
  document.addEventListener('keydown', keyDown, true)
  if (requestedOpen.value) void openTip()
})
onBeforeUnmount(() => {
  unmounted = true
  contentShadow.Dispose()
  animation?.cancel()
  resizeObserver?.disconnect()
  window.removeEventListener('resize', viewportChanged)
  window.removeEventListener('scroll', viewportChanged, true)
  document.removeEventListener('pointerdown', pointerDown, true)
  document.removeEventListener('keydown', keyDown, true)
})
</script>

<style>
.teaching-tip-host { display: none; }
.teaching-tip-light-dismiss-indicator {
  position: fixed;
  z-index: calc(var(--win-tip-z-index, 2147483646) - 1);
  background: transparent;
  touch-action: none;
}
.teaching-tip-root {
  position: fixed;
  z-index: var(--win-tip-z-index, 2147483646);
  width: max-content;
  min-width: var(--teaching-tip-min-width, var(--TeachingTipMinWidth, 320px));
  max-width: var(--teaching-tip-width);
  min-height: var(--TeachingTipMinHeight, 40px);
  max-height: var(--teaching-tip-height);
  box-sizing: border-box;
  padding: 0;
  color: var(--teaching-tip-foreground, var(--TextFillColorPrimaryBrush));
  font-size: var(--winui-font-Body-size);
  line-height: var(--winui-font-Body-line);
  outline: none;
}
.teaching-tip-layout-root.win-grid, .teaching-tip-tail-occlusion-grid.win-grid { position: relative; min-width: 0; }
.teaching-tip-content-root-grid.win-grid {
  min-width: 0;
  max-height: calc(var(--teaching-tip-height) - 16px);
  grid-template-rows: auto minmax(0, 1fr) auto !important;
  border: var(--teaching-tip-border-width, 1px) solid transparent;
  border-radius: var(--teaching-tip-radius, var(--OverlayCornerRadius, 8px));
  overflow: visible;
  position: relative;
}
.teaching-tip-hero-content-border { min-width: 0; min-height: 0; overflow: hidden; max-height: calc(var(--teaching-tip-height) - 88px); }
.teaching-tip-container.hero-top .teaching-tip-hero-content-border { border-radius: var(--teaching-tip-radius, 8px) var(--teaching-tip-radius, 8px) 0 0; }
.teaching-tip-container.hero-bottom .teaching-tip-hero-content-border { border-radius: 0 0 var(--teaching-tip-radius, 8px) var(--teaching-tip-radius, 8px); }
.teaching-tip-hero-content-border .win-image-host { max-width: 100%; }
.teaching-tip-hero-content-border .win-image { max-width: 100%; }
.teaching-tip-non-hero-content-root-grid { position: relative; min-width: 0; min-height: 0; }
.teaching-tip-scroll-viewer { min-width: 0; min-height: 0; max-height: calc(var(--teaching-tip-height) - 18px); }
.teaching-tip-scroll-viewer .win-scroll-viewer-viewport { min-width: 0; }
.teaching-tip-title { color: var(--TeachingTipTitleForegroundBrush, var(--TextFillColorPrimaryBrush)); }
.teaching-tip-subtitle { color: var(--TeachingTipSubtitleForegroundBrush, var(--TextFillColorPrimaryBrush)); }
.teaching-tip-main-content-presenter { min-width: 0; max-width: 100%; overflow: hidden; }
.teaching-tip-presenter-text { overflow-wrap: anywhere; white-space: normal; }
.teaching-tip-action-button, .teaching-tip-close-button { min-width: 0; white-space: normal; overflow-wrap: anywhere; }
.teaching-tip-alternate-close-button { position: absolute; right: 0; top: 0; }
/* Native AlternateCloseButtonStyle: the 40 DIP hit target contains a
   transparently padded 32 DIP ContentPresenter. Only the presenter
   paints CommonStates; the outer Button must never paint a second layer. */
.teaching-tip-alternate-close-button.win-btn {
  background: transparent; border: 0; box-shadow: none;
  --ButtonBackground: var(--TeachingTipAlternateCloseButtonBackground);
  --ButtonBackgroundPointerOver: var(--TeachingTipAlternateCloseButtonBackgroundPointerOver);
  --ButtonBackgroundPressed: var(--TeachingTipAlternateCloseButtonBackgroundPressed);
  --ButtonBackgroundDisabled: var(--TeachingTipAlternateCloseButtonBackgroundDisabled);
  --ButtonForeground: var(--TeachingTipAlternateCloseButtonForeground);
  --ButtonForegroundPointerOver: var(--TeachingTipAlternateCloseButtonForegroundPointerOver);
  --ButtonForegroundPressed: var(--TeachingTipAlternateCloseButtonForegroundPressed);
  --ButtonForegroundDisabled: var(--TeachingTipAlternateCloseButtonForegroundDisabled);
  --ButtonBorderBrush: var(--TeachingTipAlternateCloseButtonBorderBrush);
  --ButtonBorderBrushPointerOver: var(--TeachingTipAlternateCloseButtonBorderBrushPointerOver);
  --ButtonBorderBrushPressed: var(--TeachingTipAlternateCloseButtonBorderBrushPressed);
  --ButtonBorderBrushDisabled: var(--TeachingTipAlternateCloseButtonBorderBrushDisabled);
}
.teaching-tip-alternate-close-button.win-btn::after { content: none; }
.teaching-tip-alternate-close-button.win-btn > .win-button-content-presenter {
  position: absolute; inset: 4px;
  width: calc(100% - 8px); height: calc(100% - 8px);
  margin: 0 !important; box-sizing: border-box;
  background-clip: padding-box;
  border-color: var(--ButtonBorderBrushCurrent) !important;
}
.teaching-tip-clip-resource { position: absolute; width: 0; height: 0; pointer-events: none; }
.teaching-tip-shadow-layer { position: absolute; inset: 0; pointer-events: none; }
.teaching-tip-shadow-caster { position: absolute; pointer-events: none; }
.teaching-tip-material { position: absolute; inset: 0; pointer-events: none; }
.teaching-tip-outline { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 1; pointer-events: none; overflow: visible; }
.teaching-tip-outline-stroke { fill: none; stroke: var(--teaching-tip-border, var(--TeachingTipBorderBrush)); stroke-linejoin: round; }
.teaching-tip-top-highlight { fill: none; stroke: var(--TeachingTipTopHighlightBrush); stroke-width: var(--TeachingTipTopHighlightHeight, 1px); }
</style>
