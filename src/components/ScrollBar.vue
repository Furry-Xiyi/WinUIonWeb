<template>
  <div ref="root" v-bind="forwardedAttrs" class="win-scrollbar scrollbar" @focus.capture="soundFocus" :class="[vertical ? 'scrollbar-vertical' : 'scrollbar-horizontal', { 'standalone-scrollbar': !hosted, expanded: expanded, 'context-open': contextOpen, dragging: dragging, 'no-auto-hide': noAutoHide, 'no-indicator': indicator === 'None', 'touch-indicator': indicator === 'TouchIndicator', 'touch-dragging': dragging && isTouchCapture, 'touch-collapsing': touchCollapsing, disabled: !enabled }]" :style="layoutStyle" role="scrollbar" :aria-orientation="vertical ? 'vertical' : 'horizontal'" :aria-valuemin="minimum" :aria-valuemax="maximum" :aria-valuenow="value" :aria-disabled="!enabled" :data-indicator-state="indicator" :data-conscious-state="expanded ? 'Expanded' : 'Collapsed'" @touchstart="guardNativeTouch" @touchmove="guardNativeTouch" @contextmenu="guardNativeContextMenu" @keydown="contextKey" @pointerdown.self="startTouch" @pointerenter="enter" @pointermove="activity" @pointerleave="leave" @wheel="wheel">
    <div class="scrollbar-mouse-root">
      <!-- Scrolling changes the thumb, not the track material. Avoid a
           synchronous acrylic style/layout read for every offset update. -->
      <div class="scrollbar-track" v-memo="[trackBackgroundStyle]" :style="trackBackgroundStyle" v-acrylic-brush.host-backdrop="trackBackgroundStyle" @pointerdown="startTrack" />
      <button class="scrollbar-button decrease" :class="{ 'is-pressed': pressed === -1 }" type="button" tabindex="-1" aria-hidden="true" :disabled="!enabled" @pointerdown="startArrow(-1, $event)">
        <FontIcon Glyph="{x:Bind DecreaseGlyph, Mode=OneWay}" FontFamily="{ThemeResource SymbolThemeFontFamily}" FontSize="{ThemeResource ScrollBarButtonArrowIconFontSize}" HorizontalAlignment="Center" VerticalAlignment="Center" />
      </button>
      <div v-show="hasThumb" class="scrollbar-thumb" :style="thumbStyle" @pointerdown="startDrag"><div class="scrollbar-thumb-visual" /></div>
      <button class="scrollbar-button increase" :class="{ 'is-pressed': pressed === 1 }" type="button" tabindex="-1" aria-hidden="true" :disabled="!enabled" @pointerdown="startArrow(1, $event)">
        <FontIcon Glyph="{x:Bind IncreaseGlyph, Mode=OneWay}" FontFamily="{ThemeResource SymbolThemeFontFamily}" FontSize="{ThemeResource ScrollBarButtonArrowIconFontSize}" HorizontalAlignment="Center" VerticalAlignment="Center" />
      </button>
    </div>
    <div class="scrollbar-panning-root"><div v-show="hasThumb" class="scrollbar-panning-thumb" :style="panningStyle" /></div>
    <component :is="contextComponents.flyout" v-if="contextComponents" ref="contextMenu" @Closed="releaseContextMenu">
      <template v-for="(item, index) in contextItems" :key="index">
        <component v-if="item === null" :is="contextComponents.separator" />
        <component v-else :is="contextComponents.item" :Text="item.text" :IsEnabled="enabled && hasThumb" @Click="invokeContextCommand(item.command)" />
      </template>
    </component>

  </div>
</template>
<script setup lang="ts">
import { useInteractionSound } from './useInteractionSound'
const soundFocus = useInteractionSound().focus
import { computed, getCurrentInstance, inject, onBeforeUnmount, onMounted, provide, ref, shallowRef, nextTick, useAttrs, watch } from 'vue'
import FontIcon from './FontIcon.vue'
import { boolValue } from './layout'
import { frameworkLayoutStyle } from './frameworkLayout'
import { resolveXamlHandler, resolveXamlValue, updateXamlBinding, xamlScopeKey } from './xamlRuntime'
import { scrollBarOwnerKey, type ScrollBarScrollEventArgs } from './scrollBarOwner'
import { uiSettings } from './uiSettings'
import { useAcrylicBrushStyle } from './AcrylicBrush'
import { vAcrylicBrush } from './acrylicBrushVisual'
import { useI18n } from './i18n'
import { getInteractionInput } from './pointerInput'
import { scrollBarGeometryStyle } from './scrollBarGeometry'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{ Value?: number | string; Minimum?: number | string; Maximum?: number | string; ViewportSize?: number | string; SmallChange?: number | string; LargeChange?: number | string; Orientation?: string; IndicatorMode?: string; IsEnabled?: boolean | string; Width?: number | string; Height?: number | string; Margin?: number | string; HorizontalAlignment?: string; VerticalAlignment?: string }>(), { Value: 0, Minimum: 0, Maximum: 1, ViewportSize: 0, SmallChange: 1, LargeChange: 10, Orientation: 'Vertical', IndicatorMode: 'None', IsEnabled: true })
const emit = defineEmits<{ Scroll: [sender: Record<string, unknown>, args: ScrollBarScrollEventArgs]; ValueChanged: [sender: Record<string, unknown>, args: { OldValue: number; NewValue: number }] }>()
const instance = getCurrentInstance(), attrs = useAttrs(), injectedOwner = inject(scrollBarOwnerKey, null)
const hosted = !!injectedOwner, owner = injectedOwner ?? {}
const root = ref<HTMLElement>()
const resolve = (v: unknown) => resolveXamlValue(v, instance)
const number = (v: unknown, fallback = 0) => Number.isFinite(Number(resolve(v))) ? Number(resolve(v)) : fallback
const vertical = computed(() => resolve(props.Orientation) !== 'Horizontal')
const orientation = computed(() => vertical.value ? 'Vertical' : 'Horizontal')
const minimum = computed(() => number(props.Minimum)), maximum = computed(() => Math.max(minimum.value, number(props.Maximum, 1)))
const viewportSize = computed(() => Math.max(0, number(props.ViewportSize)))
const enabled = computed(() => boolValue(resolve(props.IsEnabled)))
const contextOpen = ref(false)
const indicator = computed(() => {
  const mode = String(resolve(props.IndicatorMode) || 'None')
  // AutoHideScrollBars is the official conscious-state setting. Standalone
  // controls consult it too; ownership is not a substitute for that setting.
  return noAutoHide.value || contextOpen.value ? 'MouseIndicator' : mode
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
const expanded = computed(() => enabled.value && (contextOpen.value || interacting.value && !waitingForHold.value || indicator.value === 'MouseIndicator' && (noAutoHide.value || over.value)))
// Native DefaultScrollBarStyle has 12-DIP repeat buttons, an 8-DIP collapsed
// thumb with a 6-DIP transparent stroke, and a separate 2-DIP panning border.
// Read the actual track geometry once per resize (not per scroll offset).
const arrowExtent = ref(12)
const mouseMinimum = ref(30)
const layoutStyle = computed(() => ({
  ...frameworkLayoutStyle(props, instance),
  ...(hosted ? {} : scrollBarGeometryStyle(root.value?.ownerDocument.defaultView ?? (typeof window === 'undefined' ? null : window), resolve(attrs.UseLayoutRounding))),
  '--scrollbar-thumb-inset': 'calc(var(--ScrollBarThumbStrokeThickness, 6px) / 2)',
}))
const forwardedAttrs = computed(() => Object.fromEntries(Object.entries(attrs).filter(([key]) => !['Scroll', 'ValueChanged'].includes(key))))
const DecreaseGlyph = computed(() => vertical.value ? '\uEDDB' : '\uEDD9'), IncreaseGlyph = computed(() => vertical.value ? '\uEDDC' : '\uEDDA')
provide(xamlScopeKey, { ...inject(xamlScopeKey, {}), DecreaseGlyph, IncreaseGlyph })
const clamp = (v: number) => Math.max(minimum.value, Math.min(maximum.value, v))
watch(() => [number(props.Value), minimum.value, maximum.value], ([v]) => { if (!drag) value.value = clamp(v!) }, { immediate: true })
const trackLength = computed(() => Math.max(0, length.value - 2 * arrowExtent.value))
const thumbLength = computed(() => Math.min(trackLength.value, Math.max(mouseMinimum.value, viewportSize.value / Math.max(1, maximum.value - minimum.value + viewportSize.value) * trackLength.value)))
const travel = computed(() => Math.max(0, trackLength.value - thumbLength.value))
const hasThumb = computed(() => maximum.value > minimum.value && travel.value > 0)
const ratio = computed(() => maximum.value > minimum.value ? (clamp(value.value) - minimum.value) / (maximum.value - minimum.value) : 0)
const position = computed(() => arrowExtent.value + ratio.value * travel.value)
const thumbStyle = computed(() => vertical.value ? { top: `${position.value}px`, height: `${thumbLength.value}px` } : { left: `${position.value}px`, width: `${thumbLength.value}px` })
// Native ScrollBar uses the entire track for the touch/panning indicator (32
// DIP minimum), while its mouse thumb uses the arrow-excluded track (30 DIP).
const panningLength = computed(() => Math.min(length.value, Math.max(32, viewportSize.value / Math.max(1, maximum.value - minimum.value + viewportSize.value) * length.value)))
const panningPosition = computed(() => ratio.value * Math.max(0, length.value - panningLength.value))
const panningStyle = computed(() => vertical.value
  ? { top: `${panningPosition.value}px`, height: `${panningLength.value}px` }
  : { left: `${panningPosition.value}px`, width: `${panningLength.value}px` })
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
const leave = () => { over.value = false; if (!contextOpen.value) owner.onHover?.(orientation.value, false) }
const guardNativeTouch = (e: TouchEvent) => {
  // Scoped to the bar, including before the hold timer. Keep content swipes native.
  if (enabled.value && e.cancelable) e.preventDefault()
}
type ContextCommand = 'here' | 'first' | 'last' | 'pageBack' | 'pageForward' | 'lineBack' | 'lineForward'
const { t } = useI18n()
const contextMenu = ref<any>(null)
// Lazy mount: the flyout presenter uses ScrollViewer, which itself uses ScrollBar.
const contextComponents = shallowRef<{flyout: any; item: any; separator: any}>()
let contextPoint = 0, contextSequence = 0
// The flyout is teleported outside the scroll bar. Keep the template owner
// in the pointer-over state while it is open, without simulating a drag or
// generating extra direct-manipulation events. Release when dismissal finishes.
const releaseContextMenu = () => {
  if (!contextOpen.value) return
  contextOpen.value = false
  owner.onHover?.(orientation.value, over.value && enabled.value)
}
const contextItems = computed(() => {
  const resources=vertical.value?{first:'Scrollbar_Vertical_First',last:'Scrollbar_Vertical_Last',pageBack:'Scrollbar_Vertical_PageBack',pageForward:'Scrollbar_Vertical_PageForward',lineBack:'Scrollbar_Vertical_LineBack',lineForward:'Scrollbar_Vertical_LineForward'}:{first:'Scrollbar_Horizontal_First',last:'Scrollbar_Horizontal_Last',pageBack:'Scrollbar_Horizontal_PageBack',pageForward:'Scrollbar_Horizontal_PageForward',lineBack:'Scrollbar_Horizontal_LineBack',lineForward:'Scrollbar_Horizontal_LineForward'}
  const item = (command: ContextCommand, key: string) => ({ command, text: t(key) })
  return [item('here','Scrollbar_Here'), null, item('first',resources.first), item('last',resources.last), null,
    item('pageBack',resources.pageBack), item('pageForward',resources.pageForward), null,
    item('lineBack',resources.lineBack), item('lineForward',resources.lineForward)]
})
const invokeContextCommand = (command: ContextCommand) => {
  if (!enabled.value || !hasThumb.value) return
  switch(command) {
    case 'here': change(minimum.value + (contextPoint - arrowExtent.value - thumbLength.value/2) / travel.value * (maximum.value-minimum.value), 'ThumbPosition'); break
    case 'first': change(minimum.value, 'First'); break
    case 'last': change(maximum.value, 'Last'); break
    case 'pageBack': change(value.value-Math.max(1, number(props.LargeChange)||viewportSize.value), 'LargeDecrement'); break
    case 'pageForward': change(value.value+Math.max(1, number(props.LargeChange)||viewportSize.value), 'LargeIncrement'); break
    case 'lineBack': change(value.value-Math.max(0, number(props.SmallChange,16)), 'SmallDecrement'); break
    case 'lineForward': change(value.value+Math.max(0, number(props.SmallChange,16)), 'SmallIncrement'); break
  }
  dispatch('Scroll', { ScrollEventType: 'EndScroll', NewValue: value.value })
}
const guardNativeContextMenu = (e: MouseEvent) => {
  if (e.defaultPrevented || !root.value) return
  const source = e.target as Element | null
  if (!source || !root.value.contains(source)) return
  if (capture && isTouchCapture.value || (e as PointerEvent).pointerType === 'touch') { e.preventDefault(); e.stopPropagation(); return }
  if (!enabled.value || !hasThumb.value || capture) return
  e.preventDefault(); e.stopPropagation()
  const keyboard = (e as PointerEvent).pointerType !== 'mouse' && (e as PointerEvent).pointerType !== 'pen' && getInteractionInput() === 'keyboard'
  void showContextMenu(keyboard, e.clientX, e.clientY)
}
const contextKey = (e: KeyboardEvent) => {
  // Match the native context-menu keyboard gesture on focusable scrollbars.
  // Some Chromium hosts do not emit a contextmenu event for a div scrollbar.
  if (e.defaultPrevented || (e.key !== 'ContextMenu' && !(e.shiftKey && e.key === 'F10')) || !enabled.value || !hasThumb.value || capture) return
  e.preventDefault(); e.stopPropagation()
  void showContextMenu(true, 0, 0)
}
const showContextMenu = async (keyboard: boolean, clientX: number, clientY: number) => {
  if (!root.value || !enabled.value || !hasThumb.value || capture) return
  const node = root.value, rect = node.getBoundingClientRect()
  contextPoint = keyboard ? position.value + thumbLength.value/2 : vertical.value ? clientY - rect.top : clientX - rect.left
  const point = keyboard ? { X: rect.left + (vertical.value ? rect.width/2 : contextPoint), Y: rect.top + (vertical.value ? contextPoint : rect.height/2) } : { X: clientX, Y: clientY }
  const seq = ++contextSequence
  contextOpen.value = true
  owner.onPointerActivity?.('mouse')
  owner.onHover?.(orientation.value, true)
  if (!contextComponents.value) {
    try {
      const [flyout, items] = await Promise.all([import('./MenuFlyout.vue'), import('./MenuFlyoutItems')])
      if (seq !== contextSequence || !node.isConnected || !enabled.value) return
      contextComponents.value = { flyout: flyout.default, item: items.MenuFlyoutItem, separator: items.MenuFlyoutSeparator }
      await nextTick()
    } catch {
      if (seq === contextSequence) releaseContextMenu()
      return
    }
  }
  if (seq !== contextSequence || !node.isConnected || !enabled.value) return
  if (!contextMenu.value) { releaseContextMenu(); return }
  try { await contextMenu.value.ShowAt(node, { ContextPoint: point, OpeningInput: keyboard ? 'keyboard' : 'pointer' }) }
  catch { if (seq === contextSequence) releaseContextMenu() }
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
  if (indicator.value === 'TouchIndicator' && !expanded.value && location >= panningPosition.value && location <= panningPosition.value + panningLength.value) startDrag(e)
  else if (location < arrowExtent.value) startArrow(-1, e)
  else if (location >= length.value - arrowExtent.value) startArrow(1, e)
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
const onWindowBlur = () => { leave(); stop(); ++contextSequence; contextMenu.value?.Hide(false); releaseContextMenu() }
onMounted(() => {
  // ResizeObserver reports the fractional layout size. clientWidth and
  // clientHeight round it, which can place the terminal thumb past its track.
  observer = new ResizeObserver(([entry]) => {
    length.value = vertical.value ? entry?.contentRect.height ?? 0 : entry?.contentRect.width ?? 0
    if (!root.value) return
    const css = getComputedStyle(root.value)
    const read = (name: string, fallback: number) => Number.parseFloat(css.getPropertyValue(name)) || fallback
    const button = root.value.querySelector<HTMLElement>('.scrollbar-button')
    const b = button?.getBoundingClientRect()
    arrowExtent.value = (vertical.value ? b?.height : b?.width) || read('--ScrollBarSize', 12)
    mouseMinimum.value = read(vertical.value ? '--ScrollBarVerticalThumbMinHeight' : '--ScrollBarHorizontalThumbMinWidth', 30)
  })
  observer.observe(root.value!); window.addEventListener('blur', onWindowBlur)
})
watch([enabled, hasThumb], ([next, thumb]) => {
  if (!next) stop()
  if (!next || !thumb) { ++contextSequence; contextMenu.value?.Hide(false); releaseContextMenu() }
})
onBeforeUnmount(() => { ++contextSequence; stop(); releaseContextMenu(); clearTouchCollapse(); observer?.disconnect(); window.removeEventListener('blur', onWindowBlur) })
defineExpose({ Value: publicValue, Minimum: minimum, Maximum: maximum, ViewportSize: viewportSize, Orientation: orientation })
</script>
<style scoped>
.win-scrollbar { position: absolute; grid-area: 1 / 1; width: var(--wui-scrollbar-size, var(--ScrollBarSize, 12px)); height: var(--wui-scrollbar-size, var(--ScrollBarSize, 12px)); min-width: 0; min-height: 0; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; z-index: 2; }
.scrollbar-vertical { top: 0; right: 0; bottom: 0; height: auto; }
.scrollbar-horizontal { left: 0; right: 0; bottom: 0; width: auto; }
.standalone-scrollbar { position: relative; inset: auto; align-self: stretch; justify-self: stretch; }
.standalone-scrollbar.scrollbar-horizontal { width: 100%; align-self: center; }
.standalone-scrollbar.scrollbar-vertical { height: 100%; justify-self: center; }
.scrollbar-mouse-root,.scrollbar-panning-root { position: absolute; inset: 0; }
.scrollbar-mouse-root { visibility: visible; transition: visibility 0s; }
.scrollbar-track { position: absolute; inset: 0; box-sizing: border-box; opacity: 0; border: var(--ScrollBarTrackBorderThemeThickness,0px) solid var(--ScrollBarTrackStroke,var(--AcrylicInAppFillColorDefaultBrush)); border-radius: calc(var(--ScrollBarCornerRadius, 3px) * 2); transition: opacity var(--ScrollBarOpacityChangeDuration, 83ms) linear; }
.scrollbar-thumb { position: absolute; width: var(--wui-scrollbar-size, var(--ScrollBarSize, 12px)); height: var(--wui-scrollbar-size, var(--ScrollBarSize, 12px)); touch-action: none; }
.scrollbar-vertical .scrollbar-thumb { right: 0; }
.scrollbar-horizontal .scrollbar-thumb { bottom: 0; }
.scrollbar-thumb-visual { position: absolute; background: transparent; opacity: 1; transition: width 167ms cubic-bezier(0,0,0,1),height 167ms cubic-bezier(0,0,0,1),transform 167ms cubic-bezier(0,0,0,1), opacity 83ms linear; }
.scrollbar-thumb-visual::before { content: ''; position: absolute; inset: var(--scrollbar-thumb-inset, 3px); border-radius: var(--ScrollBarCornerRadius,3px); background: var(--ScrollBarPanningThumbBackground,var(--ControlStrongFillColorDefaultBrush)); }
.scrollbar-vertical .scrollbar-thumb-visual { width: var(--wui-scrollbar-collapsed-vertical, var(--ScrollBarVerticalThumbMinWidth, 8px)); height: 100%; right: 0; }
.scrollbar-horizontal .scrollbar-thumb-visual { width: 100%; height: var(--wui-scrollbar-collapsed-horizontal, var(--ScrollBarHorizontalThumbMinHeight, 8px)); bottom: 0; }
.expanded .scrollbar-thumb-visual::before { background: var(--ScrollBarThumbBackground,var(--ControlStrongFillColorDefaultBrush)); }
.scrollbar-thumb:hover .scrollbar-thumb-visual::before { background: var(--ScrollBarThumbFillPointerOver,var(--ControlStrongFillColorDefaultBrush)); }
.dragging .scrollbar-thumb-visual::before { background: var(--ScrollBarThumbFillPressed,var(--ControlStrongFillColorDefaultBrush)); }
.scrollbar-button { position: absolute; display: grid; place-items: center; border: 0; padding: 0; width: var(--wui-scrollbar-size, var(--ScrollBarSize, 12px)); height: var(--wui-scrollbar-size, var(--ScrollBarSize, 12px)); min-width: var(--wui-scrollbar-size, var(--ScrollBarSize, 12px)); min-height: var(--wui-scrollbar-size, var(--ScrollBarSize, 12px)); background: var(--ScrollBarButtonBackground,transparent); color: var(--ScrollBarButtonArrowForeground,var(--ControlStrongFillColorDefaultBrush)); opacity: 0; transition: opacity 83ms linear; touch-action: none; }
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
.expanded .scrollbar-track,.expanded .scrollbar-button { opacity: 1; transition-delay: var(--ScrollBarExpandBeginTime, 400ms); }
.expanded.scrollbar-vertical .scrollbar-thumb-visual { width: var(--wui-scrollbar-size, var(--ScrollBarSize, 12px)); transition-delay: var(--ScrollBarExpandBeginTime, 400ms); }
.expanded.scrollbar-horizontal .scrollbar-thumb-visual { height: var(--wui-scrollbar-size, var(--ScrollBarSize, 12px)); transition-delay: var(--ScrollBarExpandBeginTime, 400ms); }
.win-scrollbar.context-open .scrollbar-track,.win-scrollbar.context-open .scrollbar-button,.win-scrollbar.context-open .scrollbar-thumb-visual { transition-delay: 0ms; }
.win-scrollbar:not(.expanded) .scrollbar-track,.win-scrollbar:not(.expanded) .scrollbar-button,.win-scrollbar:not(.expanded) .scrollbar-thumb-visual { transition-delay: var(--ScrollBarContractBeginTime, 500ms); }
.no-auto-hide .scrollbar-track,.no-auto-hide .scrollbar-button { transition: none; }
.no-auto-hide .scrollbar-thumb-visual { transition: opacity 83ms linear; }
/* The touch hold already supplies the delay. Replay the existing expansion immediately while tracking the finger. */
.win-scrollbar.touch-dragging .scrollbar-thumb-visual { transition: width 167ms cubic-bezier(0,0,0,1), height 167ms cubic-bezier(0,0,0,1), transform 167ms cubic-bezier(0,0,0,1), opacity 83ms linear; }
.win-scrollbar.touch-dragging .scrollbar-track,.win-scrollbar.touch-dragging .scrollbar-button { transition: opacity 83ms linear; }
.scrollbar-panning-root { pointer-events: none; visibility: hidden; opacity: 0; transition: opacity 83ms linear, visibility 0s linear 167ms; }
.scrollbar-panning-thumb { position: absolute; background: var(--ScrollBarPanningThumbBackground,var(--ControlStrongFillColorDefaultBrush)); }
.scrollbar-vertical .scrollbar-panning-thumb { width: 2px; right: var(--ScrollBarThumbOffset, 2px); }
.scrollbar-horizontal .scrollbar-panning-thumb { height: 2px; bottom: var(--ScrollBarThumbOffset, 2px); }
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
.no-indicator.scrollbar-vertical:not(.expanded) .scrollbar-thumb-visual { width: var(--wui-scrollbar-collapsed-vertical, var(--ScrollBarVerticalThumbMinWidth, 8px)); }
.no-indicator.scrollbar-horizontal:not(.expanded) .scrollbar-thumb-visual { height: var(--wui-scrollbar-collapsed-horizontal, var(--ScrollBarHorizontalThumbMinHeight, 8px)); }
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




