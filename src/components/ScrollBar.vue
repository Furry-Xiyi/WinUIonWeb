<template>
  <div ref="root" v-bind="forwardedAttrs" class="win-scrollbar scrollbar" @focus.capture="soundFocus" :class="[vertical ? 'scrollbar-vertical' : 'scrollbar-horizontal', { expanded: expanded, dragging: dragging, 'no-auto-hide': noAutoHide, 'no-indicator': indicator === 'None', 'touch-indicator': indicator === 'TouchIndicator', 'touch-dragging': dragging && isTouchCapture, 'touch-collapsing': touchCollapsing, disabled: !enabled }]" :style="layoutStyle" role="scrollbar" :aria-orientation="vertical ? 'vertical' : 'horizontal'" :aria-valuemin="minimum" :aria-valuemax="maximum" :aria-valuenow="value" :aria-disabled="!enabled" :data-indicator-state="indicator" :data-conscious-state="expanded ? 'Expanded' : 'Collapsed'" @touchstart="guardNativeTouch" @touchmove="guardNativeTouch" @contextmenu="guardNativeContextMenu" @pointerdown.self="startTouch" @pointerenter="enter" @pointermove="activity" @pointerleave="leave" @wheel="wheel">
    <div class="scrollbar-mouse-root">
      <div class="scrollbar-track" :style="trackBackgroundStyle" v-acrylic-brush.host-backdrop="trackBackgroundStyle" @pointerdown="startTrack" />
      <button class="scrollbar-button decrease" :class="{ 'is-pressed': pressed === -1 }" type="button" tabindex="-1" aria-hidden="true" :disabled="!enabled" @pointerdown="startArrow(-1, $event)">
        <FontIcon Glyph="{x:Bind DecreaseGlyph, Mode=OneWay}" FontFamily="{ThemeResource SymbolThemeFontFamily}" FontSize="{ThemeResource ScrollBarButtonArrowIconFontSize}" HorizontalAlignment="Center" VerticalAlignment="Center" />
      </button>
      <div v-show="hasThumb" class="scrollbar-thumb" :style="thumbStyle" @pointerdown="startDrag"><div class="scrollbar-thumb-visual" /></div>
      <button class="scrollbar-button increase" :class="{ 'is-pressed': pressed === 1 }" type="button" tabindex="-1" aria-hidden="true" :disabled="!enabled" @pointerdown="startArrow(1, $event)">
        <FontIcon Glyph="{x:Bind IncreaseGlyph, Mode=OneWay}" FontFamily="{ThemeResource SymbolThemeFontFamily}" FontSize="{ThemeResource ScrollBarButtonArrowIconFontSize}" HorizontalAlignment="Center" VerticalAlignment="Center" />
      </button>
    </div>
    <div class="scrollbar-panning-root"><div v-show="hasThumb" class="scrollbar-panning-thumb" :style="panningStyle" /></div>
  </div>
</template>
<script setup lang="ts">
import { useInteractionSound } from './useInteractionSound'
const soundFocus = useInteractionSound().focus
import { computed, getCurrentInstance, inject, onBeforeUnmount, onMounted, provide, ref, useAttrs, watch } from 'vue'
import FontIcon from './FontIcon.vue'
import { boolValue } from './layout'
import { frameworkLayoutStyle } from './frameworkLayout'
import { resolveXamlHandler, resolveXamlValue, updateXamlBinding, xamlScopeKey } from './xamlRuntime'
import { scrollBarOwnerKey, type ScrollBarScrollEventArgs } from './scrollBarOwner'
import { uiSettings } from './uiSettings'
import { useAcrylicBrushStyle } from './AcrylicBrush'
import { vAcrylicBrush } from './acrylicBrushVisual'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{ Value?: number | string; Minimum?: number | string; Maximum?: number | string; ViewportSize?: number | string; SmallChange?: number | string; LargeChange?: number | string; Orientation?: string; IndicatorMode?: string; IsEnabled?: boolean | string; Width?: number | string; Height?: number | string; Margin?: number | string; HorizontalAlignment?: string; VerticalAlignment?: string }>(), { Value: 0, Minimum: 0, Maximum: 1, ViewportSize: 0, SmallChange: 1, LargeChange: 10, Orientation: 'Vertical', IndicatorMode: 'None', IsEnabled: true })
const emit = defineEmits<{ Scroll: [sender: Record<string, unknown>, args: ScrollBarScrollEventArgs]; ValueChanged: [sender: Record<string, unknown>, args: { OldValue: number; NewValue: number }] }>()
const instance = getCurrentInstance(), attrs = useAttrs(), owner = inject(scrollBarOwnerKey, {})
const root = ref<HTMLElement>()
const resolve = (v: unknown) => resolveXamlValue(v, instance)
const number = (v: unknown, fallback = 0) => Number.isFinite(Number(resolve(v))) ? Number(resolve(v)) : fallback
const vertical = computed(() => resolve(props.Orientation) !== 'Horizontal')
const orientation = computed(() => vertical.value ? 'Vertical' : 'Horizontal')
const minimum = computed(() => number(props.Minimum)), maximum = computed(() => Math.max(minimum.value, number(props.Maximum, 1)))
const viewportSize = computed(() => Math.max(0, number(props.ViewportSize)))
const enabled = computed(() => boolValue(resolve(props.IsEnabled)))
const indicator = computed(() => {
  const mode = String(resolve(props.IndicatorMode) || 'None')
  // AutoHideScrollBars is the official conscious-state setting. Standalone
  // controls consult it too; ownership is not a substitute for that setting.
  return noAutoHide.value ? 'MouseIndicator' : mode
})
const value = ref(0), over = ref(false), pressed = ref(0), length = ref(0)
const interacting = ref(false), dragging = ref(false), isTouchCapture = ref(false), waitingForHold = ref(false), touchCollapsing = ref(false)
let collapseTimer: ReturnType<typeof setTimeout> | undefined
const clearTouchCollapse = () => { clearTimeout(collapseTimer); collapseTimer = undefined; touchCollapsing.value = false }
const startTouchCollapse = () => {
  if (noAutoHide.value || !enabled.value || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  touchCollapsing.value = true
  collapseTimer = setTimeout(clearTouchCollapse, 167)
}
const trackBackgroundStyle = useAcrylicBrushStyle(() => `{ThemeResource ScrollBarTrackFill${!enabled.value ? 'Disabled' : dragging.value || interacting.value ? 'Pressed' : over.value ? 'PointerOver' : ''}}`, instance)
let capture: { id: number; node: HTMLElement } | null = null
let drag: { start: number; value: number; travel: number; range: number } | null = null
let hold: { x: number; y: number; lastX: number; lastY: number; timer: ReturnType<typeof setTimeout> } | null = null
const noAutoHide = computed(() => !(owner.autoHide?.() ?? uiSettings.AutoHideScrollBars))
const expanded = computed(() => enabled.value && (interacting.value && !waitingForHold.value || indicator.value === 'MouseIndicator' && (noAutoHide.value || over.value)))
const arrowExtent = 12
const thumbVisualInset = 3
const layoutStyle = computed(() => ({
  ...frameworkLayoutStyle(props, instance),
  '--scrollbar-thumb-inset': `${thumbVisualInset}px`,
}))
const forwardedAttrs = computed(() => Object.fromEntries(Object.entries(attrs).filter(([key]) => !['Scroll', 'ValueChanged'].includes(key))))
const DecreaseGlyph = computed(() => vertical.value ? '\uEDDB' : '\uEDD9'), IncreaseGlyph = computed(() => vertical.value ? '\uEDDC' : '\uEDDA')
provide(xamlScopeKey, { ...inject(xamlScopeKey, {}), DecreaseGlyph, IncreaseGlyph })
const clamp = (v: number) => Math.max(minimum.value, Math.min(maximum.value, v))
watch(() => [number(props.Value), minimum.value, maximum.value], ([v]) => { if (!drag) value.value = clamp(v!) }, { immediate: true })
const trackLength = computed(() => Math.max(0, length.value - 2 * arrowExtent))
const thumbLength = computed(() => Math.min(trackLength.value, Math.max(30, viewportSize.value / Math.max(1, maximum.value - minimum.value + viewportSize.value) * trackLength.value)))
const travel = computed(() => Math.max(0, trackLength.value - thumbLength.value))
const hasThumb = computed(() => maximum.value > minimum.value && travel.value > 0)
const ratio = computed(() => maximum.value > minimum.value ? (clamp(value.value) - minimum.value) / (maximum.value - minimum.value) : 0)
const position = computed(() => arrowExtent + ratio.value * travel.value)
const thumbStyle = computed(() => vertical.value ? { top: `${position.value}px`, height: `${thumbLength.value}px` } : { left: `${position.value}px`, width: `${thumbLength.value}px` })
// Only the thickness changes when the panning indicator replaces the thumb.
// Use the same arrow-excluded track and the same painted endpoints.
const panningStyle = computed(() => {
  const start = `${position.value + thumbVisualInset}px`
  const extent = `${Math.max(0, thumbLength.value - 2 * thumbVisualInset)}px`
  return vertical.value ? { top: start, height: extent } : { left: start, width: extent }
})
const publicValue = computed({ get: () => value.value, set: next => { value.value = clamp(Number(next)); updateXamlBinding(props.Value, value.value, instance) } })
const sender = { get Value() { return value.value }, get Minimum() { return minimum.value }, get Maximum() { return maximum.value }, get ViewportSize() { return viewportSize.value }, get Orientation() { return orientation.value } }
function dispatch(name: 'Scroll', args: ScrollBarScrollEventArgs): void
function dispatch(name: 'ValueChanged', args: { OldValue: number; NewValue: number }): void
function dispatch(name: 'Scroll' | 'ValueChanged', args: ScrollBarScrollEventArgs | { OldValue: number; NewValue: number }) {
  ;(emit as (...args: unknown[]) => void)(name, sender, args)
  if (!instance?.vnode.props?.[`on${name}`]) resolveXamlHandler(attrs[name], instance)?.(sender, args)
}
const change = (v: number, type: ScrollBarScrollEventArgs['ScrollEventType']) => {
  const old = value.value, next = clamp(v)
  value.value = next
  updateXamlBinding(props.Value, next, instance)
  if (old !== next) dispatch('ValueChanged', { OldValue: old, NewValue: next })
  dispatch('Scroll', { ScrollEventType: type, NewValue: next })
  return old !== next
}
let repeat: ReturnType<typeof setTimeout> | undefined, observer: ResizeObserver | undefined
const activity = (e: PointerEvent) => { if (enabled.value) owner.onPointerActivity?.(e.pointerType || 'mouse') }
const enter = (e: PointerEvent) => { if (e.pointerType === 'touch') return; over.value = true; owner.onHover?.(orientation.value, true); activity(e) }
const leave = () => { over.value = false; owner.onHover?.(orientation.value, false) }
const guardNativeTouch = (e: TouchEvent) => {
  // Scoped to the bar, including before the hold timer. Keep content swipes native.
  if (enabled.value && e.cancelable) e.preventDefault()
}
const guardNativeContextMenu = (e: MouseEvent) => {
  if (capture && isTouchCapture.value) { e.preventDefault(); e.stopPropagation() }
}
const begin = (e: PointerEvent) => {
  const node = root.value
  if (!node || !enabled.value || e.button !== 0 || capture || (e.pointerType === 'touch' && !e.isPrimary)) return false
  clearTouchCollapse()
  if (e.pointerType === 'touch') leave()
  isTouchCapture.value = e.pointerType === 'touch'; activity(e); interacting.value = true; capture = { id: e.pointerId, node }
  try { capture.node.setPointerCapture(e.pointerId) } catch { /* Cancellation ends the interaction below. */ }
  document.addEventListener('pointermove', move); document.addEventListener('pointerup', stop); document.addEventListener('pointercancel', stop)
  capture.node.addEventListener('lostpointercapture', stop); owner.onInteraction?.(orientation.value, true); e.preventDefault(); return true
}
const startArrow = (direction: number, e: PointerEvent) => {
  if (!begin(e)) return
  pressed.value = direction
  const step = () => change(value.value + direction * Math.max(0, number(props.SmallChange, 16)), direction < 0 ? 'SmallDecrement' : 'SmallIncrement')
  step()
  const run = () => { if (!capture) return; step(); repeat = setTimeout(run, 50) }
  repeat = setTimeout(run, 250)
}
const startTrack = (e: PointerEvent) => {
  if (!hasThumb.value) return
  if (!begin(e)) return
  const rect = root.value!.getBoundingClientRect(), location = vertical.value ? e.clientY - rect.top : e.clientX - rect.left
  const direction = location < position.value ? -1 : 1
  const step = () => { if (direction < 0 && location >= position.value || direction > 0 && location <= position.value + thumbLength.value) return false; return change(value.value + direction * Math.max(1, number(props.LargeChange) || viewportSize.value), direction < 0 ? 'LargeDecrement' : 'LargeIncrement') }
  step(); const run = () => { if (capture && step()) repeat = setTimeout(run, 50) }; repeat = setTimeout(run, 250)
}
const beginThumbDrag = (x: number, y: number) => {
  dragging.value = true
  drag = { start: vertical.value ? y : x, value: value.value, travel: travel.value, range: maximum.value - minimum.value }
}
const vibrateTouchHold = () => {
  const device = root.value?.ownerDocument.defaultView?.navigator
  // Browsers require a prior user gesture and may not expose vibration at all.
  if (typeof device?.vibrate !== 'function' || device.userActivation?.hasBeenActive === false) return
  try { device.vibrate(10) } catch { /* Haptics must never interrupt dragging. */ }
}
const startDrag = (e: PointerEvent) => {
  if (!hasThumb.value || !begin(e)) return
  if (!isTouchCapture.value) {
    beginThumbDrag(e.clientX, e.clientY)
    return
  }
  waitingForHold.value = true
  const x = e.clientX, y = e.clientY
  hold = { x, y, lastX: x, lastY: y, timer: setTimeout(() => {
    const current = hold
    hold = null
    if (!current || !capture) return
    if (!hasThumb.value) { stop(); return }
    waitingForHold.value = false
    beginThumbDrag(current.lastX, current.lastY)
    vibrateTouchHold()
  }, 400) }
}
// The thin panning indicator doesn't own pointer events. Start direct
// interaction from the scrollbar's gutter without intercepting content pans.
const startTouch = (e: PointerEvent) => {
  if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return
  const rect = root.value!.getBoundingClientRect()
  const location = vertical.value ? e.clientY - rect.top : e.clientX - rect.left
  if (location < arrowExtent) startArrow(-1, e)
  else if (location >= length.value - arrowExtent) startArrow(1, e)
  else if (location >= position.value && location <= position.value + thumbLength.value) startDrag(e)
  else startTrack(e)
}
const move = (e: PointerEvent) => {
  if (!capture || capture.id !== e.pointerId) return
  if (hold) {
    if (Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 8) { stop(e); return }
    hold.lastX = e.clientX; hold.lastY = e.clientY
    return
  }
  if (!drag) return
  const delta = (vertical.value ? e.clientY : e.clientX) - drag.start
  change(drag.value + delta / Math.max(1, drag.travel) * drag.range, 'ThumbTrack')
  e.preventDefault()
}
function stop(e?: PointerEvent | Event) {
  if (e && 'pointerId' in e && capture && e.pointerId !== capture.id) return
  const current = capture, wasDrag = !!drag
  const fold = wasDrag && isTouchCapture.value
  capture = null; drag = null; pressed.value = 0; interacting.value = false; dragging.value = false; waitingForHold.value = false; isTouchCapture.value = false
  if (hold) clearTimeout(hold.timer)
  hold = null
  if (repeat) clearTimeout(repeat); repeat = undefined
  document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', stop); document.removeEventListener('pointercancel', stop)
  if (current) { current.node.removeEventListener('lostpointercapture', stop); try { if (current.node.hasPointerCapture(current.id)) current.node.releasePointerCapture(current.id) } catch {} }
  if (!current) return
  if (fold) startTouchCollapse()
  // Finish a cancelled gesture without committing deferred scroll.
  if (wasDrag && e?.type !== 'pointercancel' && e?.type !== 'lostpointercapture') dispatch('Scroll', { ScrollEventType: 'ThumbPosition', NewValue: value.value })
  dispatch('Scroll', { ScrollEventType: 'EndScroll', NewValue: value.value }); owner.onInteraction?.(orientation.value, false)
}
const wheel = (e: WheelEvent) => { if (!enabled.value) return; const delta = vertical.value ? e.deltaY : e.deltaX || e.deltaY; if (change(value.value + delta, delta < 0 ? 'SmallDecrement' : 'SmallIncrement')) { e.preventDefault(); e.stopPropagation() } }
const onWindowBlur = () => { leave(); stop() }
onMounted(() => {
  // ResizeObserver reports the fractional layout size. clientWidth and
  // clientHeight round it, which can place the terminal thumb past its track.
  observer = new ResizeObserver(([entry]) => { length.value = vertical.value ? entry?.contentRect.height ?? 0 : entry?.contentRect.width ?? 0 })
  observer.observe(root.value!); window.addEventListener('blur', onWindowBlur)
})
watch(enabled, next => { if (!next) stop() })
onBeforeUnmount(() => { stop(); clearTouchCollapse(); observer?.disconnect(); window.removeEventListener('blur', onWindowBlur) })
defineExpose({ Value: publicValue, Minimum: minimum, Maximum: maximum, ViewportSize: viewportSize, Orientation: orientation })
</script>
<style scoped>
.win-scrollbar { position: absolute; grid-area: 1 / 1; width: 12px; height: 12px; min-width: 0; min-height: 0; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; z-index: 2; }
.scrollbar-vertical { top: 0; right: 0; bottom: 0; height: auto; }
.scrollbar-horizontal { left: 0; right: 0; bottom: 0; width: auto; }
.scrollbar-mouse-root,.scrollbar-panning-root { position: absolute; inset: 0; }
.scrollbar-mouse-root { visibility: visible; transition: visibility 0s; }
.scrollbar-track { position: absolute; inset: 0; box-sizing: border-box; opacity: 0; border: var(--ScrollBarTrackBorderThemeThickness,0px) solid var(--ScrollBarTrackStroke,var(--AcrylicInAppFillColorDefaultBrush)); border-radius: 6px; transition: opacity 83ms linear; }
.scrollbar-thumb { position: absolute; width: 12px; height: 12px; touch-action: none; }
.scrollbar-vertical .scrollbar-thumb { right: 0; }
.scrollbar-horizontal .scrollbar-thumb { bottom: 0; }
.scrollbar-thumb-visual { position: absolute; background: transparent; opacity: 1; transition: width 167ms cubic-bezier(0,0,0,1),height 167ms cubic-bezier(0,0,0,1),transform 167ms cubic-bezier(0,0,0,1), opacity 83ms linear; }
.scrollbar-thumb-visual::before { content: ''; position: absolute; inset: var(--scrollbar-thumb-inset, 3px); border-radius: var(--ScrollBarCornerRadius,3px); background: var(--ScrollBarPanningThumbBackground,var(--ControlStrongFillColorDefaultBrush)); }
.scrollbar-vertical .scrollbar-thumb-visual { width: 8px; height: 100%; right: 0; }
.scrollbar-horizontal .scrollbar-thumb-visual { width: 100%; height: 8px; bottom: 0; }
.scrollbar-thumb:hover .scrollbar-thumb-visual::before { background: var(--ScrollBarThumbFillPointerOver,var(--ControlStrongFillColorDefaultBrush)); }
.dragging .scrollbar-thumb-visual::before { background: var(--ScrollBarThumbFillPressed,var(--ControlStrongFillColorDefaultBrush)); }
.scrollbar-button { position: absolute; display: grid; place-items: center; border: 0; padding: 0; width: 12px; height: 12px; min-width: 12px; min-height: 12px; background: var(--ScrollBarButtonBackground,transparent); color: var(--ScrollBarButtonArrowForeground,var(--ControlStrongFillColorDefaultBrush)); opacity: 0; transition: opacity 83ms linear; touch-action: none; }
.scrollbar-button.decrease { top: 0; left: 0; }
.scrollbar-button.increase { bottom: 0; right: 0; }
.scrollbar-vertical .decrease { padding-top: 4px; }
.scrollbar-vertical .increase { padding-bottom: 4px; }
.scrollbar-horizontal .decrease { padding-left: 4px; }
.scrollbar-horizontal .increase { padding-right: 4px; }
.scrollbar-button:hover { color: var(--ScrollBarButtonArrowForegroundPointerOver,var(--TextFillColorSecondaryBrush)); }
.scrollbar-button.is-pressed { color: var(--ScrollBarButtonArrowForegroundPressed,var(--TextFillColorSecondaryBrush)); }
.scrollbar-button :deep(.win-font-icon) { transform-origin: center; }
.scrollbar-button.is-pressed :deep(.win-font-icon) { animation: scroll-arrow-pressed 16ms steps(1,end) forwards; }
@keyframes scroll-arrow-pressed { to { transform: scale(var(--ScrollBarButtonArrowScalePressed,0.875)); } }
.expanded .scrollbar-track,.expanded .scrollbar-button { opacity: 1; transition-delay: 400ms; }
.expanded.scrollbar-vertical .scrollbar-thumb-visual { width: 12px; transition-delay: 400ms; }
.expanded.scrollbar-horizontal .scrollbar-thumb-visual { height: 12px; transition-delay: 400ms; }
.win-scrollbar:not(.expanded) .scrollbar-track,.win-scrollbar:not(.expanded) .scrollbar-button,.win-scrollbar:not(.expanded) .scrollbar-thumb-visual { transition-delay: 500ms; }
.no-auto-hide .scrollbar-track,.no-auto-hide .scrollbar-button { transition: none; }
.no-auto-hide .scrollbar-thumb-visual { transition: opacity 83ms linear; }
/* The touch hold already supplies the delay. Replay the existing expansion immediately while tracking the finger. */
.win-scrollbar.touch-dragging .scrollbar-thumb-visual { transition: width 167ms cubic-bezier(0,0,0,1), height 167ms cubic-bezier(0,0,0,1), transform 167ms cubic-bezier(0,0,0,1), opacity 83ms linear; }
.win-scrollbar.touch-dragging .scrollbar-track,.win-scrollbar.touch-dragging .scrollbar-button { transition: opacity 83ms linear; }
.scrollbar-panning-root { pointer-events: none; visibility: hidden; opacity: 0; transition: opacity 83ms linear, visibility 0s linear 167ms; }
.scrollbar-panning-thumb { position: absolute; background: var(--ScrollBarPanningThumbBackground,var(--ControlStrongFillColorDefaultBrush)); }
.scrollbar-vertical .scrollbar-panning-thumb { width: 2px; right: 2px; }
.scrollbar-horizontal .scrollbar-panning-thumb { height: 2px; bottom: 2px; }
.touch-indicator:not(.expanded):not(.touch-collapsing) .scrollbar-mouse-root { visibility: hidden; }
.touch-indicator:not(.expanded):not(.touch-collapsing) .scrollbar-panning-root { visibility: visible; opacity: 1; transition: none; }
/* Let the expanded visual narrow and the chrome fade before swapping to the
   panning indicator. The persistent-scrollbar setting still keeps it open. */
.win-scrollbar.touch-collapsing:not(.expanded) .scrollbar-mouse-root { visibility: visible; pointer-events: none; }
.win-scrollbar.touch-collapsing:not(.expanded) .scrollbar-thumb-visual,
.win-scrollbar.touch-collapsing:not(.expanded) .scrollbar-track,
.win-scrollbar.touch-collapsing:not(.expanded) .scrollbar-button { transition-delay: 0ms; }
.no-indicator:not(.expanded) .scrollbar-mouse-root { visibility: hidden; transition-delay: 83ms; pointer-events: none; }
.win-scrollbar.no-indicator:not(.expanded) .scrollbar-track,.win-scrollbar.no-indicator:not(.expanded) .scrollbar-button { opacity: 0; transition-delay: 0ms; }
.win-scrollbar.no-indicator:not(.expanded) .scrollbar-thumb-visual { opacity: 0; transition-delay: 0ms; }
.no-indicator.scrollbar-vertical .scrollbar-thumb-visual { width: 8px; }
.no-indicator.scrollbar-horizontal .scrollbar-thumb-visual { height: 8px; }
.no-indicator .scrollbar-panning-root { opacity: 0; pointer-events: none; }
.disabled { pointer-events: none; }
.disabled .scrollbar-mouse-root,.disabled .scrollbar-panning-root { opacity: 0.5; }
.disabled .scrollbar-track { border-color: var(--ScrollBarTrackStrokeDisabled,var(--AcrylicInAppFillColorDefaultBrush)); }
.disabled .scrollbar-panning-thumb { background: var(--ScrollBarPanningThumbBackgroundDisabled,var(--ControlStrongFillColorDisabledBrush)); }
.disabled .scrollbar-thumb-visual { opacity: 0; }
.disabled .scrollbar-thumb-visual::before { background: var(--ScrollBarThumbFillDisabled,var(--ControlStrongFillColorDisabledBrush)); }
.scrollbar-button:disabled { color: var(--ScrollBarButtonArrowForegroundDisabled,var(--ControlStrongFillColorDisabledBrush)); }
@media (prefers-reduced-motion: reduce) { .scrollbar-thumb-visual,.scrollbar-track,.scrollbar-button,.win-scrollbar.touch-dragging .scrollbar-thumb-visual,.win-scrollbar.touch-dragging .scrollbar-track,.win-scrollbar.touch-dragging .scrollbar-button { transition-duration: 0ms; } }
</style>
