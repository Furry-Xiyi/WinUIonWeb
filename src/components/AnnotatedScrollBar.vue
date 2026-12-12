<script setup lang="ts">
import { useInteractionSound } from './useInteractionSound'
const soundFocus = useInteractionSound().focus
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, reactive, ref, shallowReactive, watch } from 'vue'
import Border from './Border.vue'
import ContentPresenter from './ContentPresenter.vue'
import FontIcon from './FontIcon.vue'
import RepeatButton from './RepeatButton.vue'
import TextBlock from './TextBlock.vue'
import ToolTip from './ToolTip.vue'
import { frameworkLayoutStyle } from './frameworkLayout'
import { resolveXamlHandler, resolveXamlValue } from './xamlRuntime'
import { boolValue } from './layout'
import { AnnotatedScrollBarDetailLabelRequestedEventArgs, AnnotatedScrollBarLabel, AnnotatedScrollBarScrollingEventArgs, AnnotatedScrollBarScrollingEventKind as Kind, getVisibleAnnotatedLabels, type AnnotatedScrollController } from './annotatedScrollBarRuntime'

defineOptions({ name: 'AnnotatedScrollBar' })
const props = withDefaults(defineProps<{
  Labels?: readonly AnnotatedScrollBarLabel[] | string
  LabelTemplate?: ((Label: AnnotatedScrollBarLabel) => unknown) | object | string
  DetailLabelTemplate?: object | string
  SmallChange?: number | string
  Width?: number | string; Height?: number | string; MinWidth?: number | string; MaxWidth?: number | string; MinHeight?: number | string; MaxHeight?: number | string
  Margin?: number | string; HorizontalAlignment?: string; VerticalAlignment?: string; Visibility?: string
  IsEnabled?: boolean | string
  Scrolling?: string; DetailLabelRequested?: string
  ScrollUpLabel?: string; ScrollDownLabel?: string
}>(), { IsEnabled: true })
const emit = defineEmits<{
  Scrolling: [sender: object, args: AnnotatedScrollBarScrollingEventArgs]
  DetailLabelRequested: [sender: object, args: AnnotatedScrollBarDetailLabelRequestedEventArgs]
}>()
const instance = getCurrentInstance()
const resolve = (value: unknown) => resolveXamlValue(value, instance)
const labelWidths = shallowReactive(new Map<number, number>())
const style = computed(() => frameworkLayoutStyle({
  Width: props.Width, Height: props.Height, MinWidth: props.MinWidth ?? Math.max(44, ...[...labelWidths].filter(([index]) => index < labels.value.length).map(([, width]) => width)),
  MinHeight: props.MinHeight, MaxWidth: props.MaxWidth, MaxHeight: props.MaxHeight,
  Margin: props.Margin, HorizontalAlignment: props.HorizontalAlignment,
  VerticalAlignment: props.VerticalAlignment, Visibility: props.Visibility,
}, instance))
const defaults = reactive<AnnotatedScrollBarLabel[]>([])
const labels = computed(() => {
  const value = resolve(props.Labels)
  return Array.isArray(value) ? value as AnnotatedScrollBarLabel[] : defaults
})
const values = reactive({ Minimum: 0, Maximum: 0, Offset: 0, ViewportSize: 0 })
let requestHandler: ((Offset: number, Kind: Kind) => void) | undefined
const ScrollController: AnnotatedScrollController = {
  SetValues(Minimum, Maximum, Offset, ViewportSize) {
    Object.assign(values, { Minimum, Maximum, Offset, ViewportSize })
  },
  SetScrollRequestHandler(Handler) { requestHandler = Handler },
}
const sender = { ScrollController, get Labels() { return labels.value }, get SmallChange() { return Number(resolve(props.SmallChange)) || 0 } }
defineExpose(sender)
const track = ref<HTMLElement | null>(null)
const height = ref(0)
const sizes = shallowReactive(new Map<number, number>())
let observer: ResizeObserver | undefined
const range = computed(() => Math.max(0, values.Maximum - values.Minimum))
const factor = computed(() => Math.max(0, height.value - 3) / Math.max(1, range.value + values.ViewportSize))
const enabled = computed(() => range.value > 0 && (props.IsEnabled == null || boolValue(resolve(props.IsEnabled))))
const visible = computed(() => getVisibleAnnotatedLabels(labels.value, height.value, factor.value, sizes))
const thumb = computed(() => Math.max(0, (values.Offset - values.Minimum) * factor.value))
const detail = ref<{ Top: number; TipTop: number; Content: unknown }>()
const tipRect = computed(() => {
  const bounds = track.value?.getBoundingClientRect()
  return bounds && detail.value ? { X: (track.value?.clientWidth ?? 1) - 1, Y: detail.value.TipTop, Width: 1, Height: 1 } : undefined
})
let pointer: number | undefined
const clamp = (offset: number) => Math.max(values.Minimum, Math.min(values.Maximum, offset))
function pointerRailPosition(event: PointerEvent) {
  const bounds = track.value?.getBoundingClientRect()
  const physical = bounds ? Math.max(0, (event.clientY - bounds.top) * (height.value / (bounds.height || 1))) : 0
  return Math.min(physical, height.value)
}
function request(offset: number, kind: Kind) {
  if (!enabled.value || !requestHandler) return
  const args = new AnnotatedScrollBarScrollingEventArgs(clamp(offset), kind)
  resolveXamlHandler(props.Scrolling, instance)?.(sender, args)
  emit('Scrolling', sender, args)
  if (!args.Cancel) requestHandler(args.ScrollOffset, kind)
}
function preview(event: PointerEvent, position = pointerRailPosition(event)) {
  if (!enabled.value || (pointer !== undefined && pointer !== event.pointerId)) return
  if (event.pointerType === 'touch' && pointer !== event.pointerId) return
  // Native tooltip is positioned above a touch point, leaving the preview
  // thumb aligned to the finger. Its content may describe the viewport tail.
  const TipTop = position - (event.pointerType === 'touch' ? 22 : 0)
  const offset = Math.min(values.Maximum + values.ViewportSize, values.Minimum + TipTop / (factor.value || 1))
  const args = new AnnotatedScrollBarDetailLabelRequestedEventArgs(offset)
  resolveXamlHandler(props.DetailLabelRequested, instance)?.(sender, args)
  emit('DetailLabelRequested', sender, args)
  detail.value = { Top: Math.min(Math.max(height.value - 3, 0), position), TipTop, Content: args.Content }
}
function start(event: PointerEvent) {
  if (!enabled.value || event.button !== 0 || pointer !== undefined) return
  event.preventDefault()
  pointer = event.pointerId
  track.value?.focus({ preventScroll: true })
  try { track.value?.setPointerCapture(event.pointerId) } catch { /* synthetic pointer */ }
  const position = pointerRailPosition(event)
  request(values.Minimum + position / (factor.value || 1), Kind.Click)
  preview(event, position)
}
function move(event: PointerEvent) {
  if (pointer !== undefined && pointer !== event.pointerId) return
  const position = pointerRailPosition(event)
  if (pointer === event.pointerId) request(values.Minimum + position / (factor.value || 1), Kind.Drag)
  preview(event, position)
}
function end(event: PointerEvent) {
  if (pointer === event.pointerId) pointer = undefined
  if (event.pointerType === 'touch' || event.type === 'pointercancel') detail.value = undefined
}
function step(direction: number) {
  const increment = sender.SmallChange > 0 ? sender.SmallChange : Math.max(1, values.ViewportSize / 8)
  request(values.Offset + direction * increment, direction > 0 ? Kind.DecrementButton : Kind.IncrementButton)
}
function key(event: KeyboardEvent) {
  if (!enabled.value) return
  if (event.key === 'ArrowDown') step(1)
  else if (event.key === 'ArrowUp') step(-1)
  else if (event.key === 'PageDown') request(values.Offset + values.ViewportSize, Kind.DecrementButton)
  else if (event.key === 'PageUp') request(values.Offset - values.ViewportSize, Kind.IncrementButton)
  else if (event.key === 'Home') request(values.Minimum, Kind.Click)
  else if (event.key === 'End') request(values.Maximum, Kind.Click)
  else return
  event.preventDefault()
}
function labelPosition(index: number) {
  return Math.max(0, Number(labels.value[index]?.ScrollOffset) * factor.value)
}
watch(factor, () => { detail.value = undefined })
onMounted(() => {
  if (!track.value) return
  height.value = track.value.clientHeight
  observer = new ResizeObserver(entries => {
    for (const entry of entries) {
      if (entry.target === track.value) height.value = entry.contentRect.height
      else if (entry.target instanceof HTMLElement) {
        const index = Number(entry.target.dataset.labelIndex)
        if (Number.isInteger(index)) {
          sizes.set(index, entry.target.offsetHeight || 13)
          labelWidths.set(index, entry.target.offsetWidth || 44)
        }
      }
    }
  })
  observer.observe(track.value)
  track.value.querySelectorAll('[data-label-index]').forEach(element => observer?.observe(element))
})
watch(labels, () => track.value?.querySelectorAll('[data-label-index]').forEach(element => observer?.observe(element)), { flush: 'post' })
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <div class="win-annotated-scroll-bar" @focus.capture="soundFocus" :style="style" :data-can-scroll="enabled">
    <RepeatButton class="win-annotated-scroll-arrow" Width="16" Height="16" MinWidth="16" MinHeight="16" Padding="0"
      :IsEnabled="enabled && values.Offset > values.Minimum" :IsTabStop="false" :aria-label="ScrollUpLabel || 'Scroll up'" @Click="step(-1)">
      <FontIcon Glyph="&#xEDDB;" FontSize="8" />
    </RepeatButton>
    <div ref="track" class="win-annotated-scroll-track" role="scrollbar" :tabindex="enabled ? 0 : -1" aria-orientation="vertical"
      :aria-label="String($attrs['AutomationProperties.Name'] ?? $attrs['aria-label'] ?? 'Annotated scroll bar')"
      :aria-valuemin="values.Minimum" :aria-valuemax="values.Maximum" :aria-valuenow="values.Offset" :aria-disabled="!enabled"
      @pointerenter="preview($event)" @pointerdown="start" @pointermove="move" @pointerleave="detail = undefined" @pointerup="end" @pointercancel="end" @lostpointercapture="end" @keydown="key">
      <Border v-for="(label, index) in labels" :key="index" class="win-annotated-scroll-label" :data-label-index="index"
        :style="{ top: labelPosition(index) + 'px', visibility: visible.has(index) ? 'visible' : 'hidden' }" aria-hidden="true">
        <ContentPresenter v-if="LabelTemplate" :Content="label" :ContentTemplate="LabelTemplate" />
        <TextBlock v-else :Text="String(label.Content ?? '')" Margin="0,-5,0,-2" TextWrapping="NoWrap" TextAlignment="Right" Style="{ThemeResource BodyTextBlockStyle}" />
      </Border>
      <Border v-if="enabled && detail && detail.Content != null" class="win-annotated-scroll-thumb ghost" :style="{ top: detail.Top + 'px' }"
        Width="30" Height="3" CornerRadius="1.5" Background="{ThemeResource AccentFillColorDisabledBrush}" aria-hidden="true" />
      <Border class="win-annotated-scroll-thumb" :style="{ top: thumb + 'px' }" Width="30" Height="3" CornerRadius="1.5"
        Background="{ThemeResource AccentFillColorDefaultBrush}" aria-hidden="true" />
    </div>
    <RepeatButton class="win-annotated-scroll-arrow" Width="16" Height="16" MinWidth="16" MinHeight="16" Padding="0"
      :IsEnabled="enabled && values.Offset < values.Maximum" :IsTabStop="false" :aria-label="ScrollDownLabel || 'Scroll down'" @Click="step(1)">
      <FontIcon Glyph="&#xEDDC;" FontSize="8" />
    </RepeatButton>
    <ToolTip :IsOpen="detail?.Content != null" :Content="detail?.Content ?? ''" :ContentTemplate="DetailLabelTemplate"
      :PlacementTarget="track" :PlacementRect="tipRect" Placement="Top" MaxWidth="360" VerticalContentAlignment="Center">
      <Border MinHeight="24" VerticalAlignment="Center">
        <ContentPresenter v-if="DetailLabelTemplate" :Content="detail?.Content" :ContentTemplate="DetailLabelTemplate" />
        <TextBlock v-else :Text="String(detail?.Content ?? '')" VerticalAlignment="Center" TextWrapping="WrapWholeWords"
          Style="{ThemeResource BaseTextBlockStyle}" />
      </Border>
    </ToolTip>
  </div>
</template>

<style scoped>
.win-annotated-scroll-bar { min-width: 44px; display: grid; grid-template-rows: 16px minmax(0, 1fr) 16px; min-height: 32px; }
.win-annotated-scroll-track { position: relative; min-height: 0; touch-action: none; cursor: default; outline-offset: -1px; }
.win-annotated-scroll-label { position: absolute; inset-inline-end: 0; width: max-content; min-width: 44px; pointer-events: none; color: var(--TextFillColorPrimaryBrush); }
.win-annotated-scroll-thumb { position: absolute; inset-inline-end: 0; z-index: 1; pointer-events: none; }
.win-annotated-scroll-arrow { justify-self: end; transition: none; --RepeatButtonBorderBrush: var(--SubtleFillColorTransparentBrush);  --RepeatButtonBackground: var(--SubtleFillColorTransparentBrush); --RepeatButtonBackgroundPointerOver: var(--SubtleFillColorTransparentBrush); --RepeatButtonBackgroundPressed: var(--SubtleFillColorTransparentBrush); --RepeatButtonBackgroundDisabled: var(--SubtleFillColorTransparentBrush); }
.win-annotated-scroll-arrow { --RepeatButtonForegroundPointerOver: var(--TextFillColorSecondaryBrush); --RepeatButtonForegroundPressed: var(--TextFillColorTertiaryBrush); }
@media (forced-colors: active) { .win-annotated-scroll-thumb:not(.ghost) { forced-color-adjust: none; background: Highlight !important; } }
</style>
