<template>
  <div ref="rootRef" v-bind="forwardedAttrs" class="win-semantic-zoom" :class="{ 'zoomed-in': isZoomedIn, 'zoomed-out': !isZoomedIn, 'is-changing-view': isChangingView, 'is-disabled': !isEnabled }"
    :style="rootStyle" :tabindex="isEnabled && isTabStop ? 0 : -1" :aria-disabled="!isEnabled"
    @keydown="onKeyDown" @wheel.capture="onWheel" @semanticzoomrequest="onSemanticZoomRequest"
    @touchstart.capture="onLegacyTouch" @touchmove.capture="onLegacyTouch" @touchend.capture="onLegacyTouch" @touchcancel.capture="onLegacyTouch"
    @pointerdown="onPointerDown" @pointermove="onPointerMove" @pointerup="onPointerEnd" @pointercancel="onPointerEnd" @lostpointercapture="onPointerEnd">
    <ScrollViewer class="semantic-zoom-scroll-viewer" HorizontalScrollMode="{x:Bind templateHorizontalScrollMode, Mode=OneWay}" HorizontalScrollBarVisibility="Hidden"
      VerticalScrollMode="{x:Bind templateVerticalScrollMode, Mode=OneWay}" VerticalScrollBarVisibility="Hidden" ZoomMode="Disabled"
      IsHorizontalRailEnabled="{x:Bind templateHorizontalRailEnabled, Mode=OneWay}" IsVerticalRailEnabled="{x:Bind templateVerticalRailEnabled, Mode=OneWay}"
      IsZoomChainingEnabled="True" IsZoomInertiaEnabled="False" IsScrollInertiaEnabled="True"
      HorizontalContentAlignment="Center" VerticalContentAlignment="Center" MinZoomFactor="0.5" MaxZoomFactor="1.0"
      AutomationProperties.AccessibilityView="Raw">
      <ScrollViewer.Template>
        <ControlTemplate TargetType="ScrollViewer"><ScrollContentPresenter x:Name="ScrollContentPresenter" /></ControlTemplate>
      </ScrollViewer.Template>
      <div class="semantic-zoom-surface" :style="surfaceStyle" v-acrylic-brush="surfaceStyle">
        <div ref="manipulatedRef" class="semantic-zoom-manipulated" :style="manipulatedStyle">
        <div ref="zoomedInPresenterRef" class="semantic-zoom-presenter zoomed-in-presenter" data-template-part="ZoomedInPresenter"
          :aria-hidden="!isZoomedIn" :inert="!isZoomedIn || !isEnabled ? true : undefined"><ZoomedInOutlet /></div>
        <div ref="zoomedOutPresenterRef" class="semantic-zoom-presenter zoomed-out-presenter" data-template-part="ZoomedOutPresenter"
          :aria-hidden="isZoomedIn" :inert="isZoomedIn || !isEnabled ? true : undefined"><ZoomedOutOutlet /></div>
        </div>
      </div>
    </ScrollViewer>
    <Button class="zoom-out-button" :class="{ visible: isZoomOutButtonVisible }" Width="12" Height="12" MinWidth="0" MinHeight="0" Padding="0" Margin="0,0,19,19"
      IsTabStop="False" HorizontalAlignment="Right" VerticalAlignment="Bottom" FontFamily="{ThemeResource SymbolThemeFontFamily}"
      FontSize="4" Content="&#xE0B8;" Click="ZoomOutButton_Click" IsEnabled="{x:Bind templateIsEnabled, Mode=OneWay}"
      AutomationProperties.Name="{x:Bind zoomOutLabel, Mode=OneWay}" />
  </div>
</template>

<script lang="ts">
const viewProperty = (name: string) => defineComponent({
  name: `SemanticZoom.${name}`, __semanticZoomProperty: name, setup() { return () => null }
})
export const SemanticZoomZoomedInView = viewProperty('ZoomedInView')
export const SemanticZoomZoomedOutView = viewProperty('ZoomedOutView')
export default { ZoomedInView: SemanticZoomZoomedInView, ZoomedOutView: SemanticZoomZoomedOutView }
</script>

<script setup lang="ts">
import { vAcrylicBrush } from './acrylicBrushVisual'
import { resolveBrushStyle, useAcrylicBrushTheme } from './AcrylicBrush'
import { cloneVNode, computed, defineComponent, Fragment, getCurrentInstance, h, nextTick, onBeforeUnmount, onMounted, provide, proxyRefs, ref, shallowRef, useAttrs, useSlots, watch, type CSSProperties, type VNode } from 'vue'
import Button from './Button.vue'
import ScrollViewer from './ScrollViewer.vue'
import { animateCalendarViewTransition } from './calendarViewTransition'
import { useI18n } from './i18n/index'
import { normalizeXamlNodes, resolveXamlHandler, resolveXamlValue, updateXamlBinding, xamlScopeKey } from './xamlRuntime'
import type { Location, ViewChangedArgs, Request, SemanticView } from './semanticZoomTypes'

defineOptions({ inheritAttrs: false })
const props = defineProps({
  ZoomedInView: { type: Object, default: null }, ZoomedOutView: { type: Object, default: null },
  IsZoomedInViewActive: { type: [Boolean, String], default: true }, CanChangeViews: { type: [Boolean, String], default: true },
  IsZoomOutButtonEnabled: { type: [Boolean, String], default: false }, IsEnabled: { type: [Boolean, String], default: true },
  IsTabStop: { type: [Boolean, String], default: false }, TabNavigation: { type: String, default: 'Once' },
  Width: { type: [Number, String], default: '' }, Height: { type: [Number, String], default: '' },
  MinWidth: { type: [Number, String], default: '' }, MaxWidth: { type: [Number, String], default: '' },
  MinHeight: { type: [Number, String], default: '' }, MaxHeight: { type: [Number, String], default: '' },
  Margin: { type: [Number, String], default: 0 }, Padding: { type: [Number, String], default: 0 },
  Background: { type: String, default: 'Transparent' }, BorderBrush: { type: String, default: 'Transparent' }, BorderThickness: { type: [Number, String], default: 0 },
  'ScrollViewer.HorizontalScrollMode': { type: String, default: 'Disabled' }, 'ScrollViewer.VerticalScrollMode': { type: String, default: 'Disabled' },
  'ScrollViewer.IsHorizontalRailEnabled': { type: [Boolean, String], default: false }, 'ScrollViewer.IsVerticalRailEnabled': { type: [Boolean, String], default: false },
  'ScrollViewer.ZoomMode': { type: String, default: 'Disabled' }
})
const emit = defineEmits<{ 'update:IsZoomedInViewActive': [boolean]; ViewChangeStarted: [unknown, ViewChangedArgs]; ViewChangeCompleted: [unknown, ViewChangedArgs] }>()
const instance = getCurrentInstance()
useAcrylicBrushTheme(instance)
const attrs = useAttrs(), slots = useSlots()
const forwardedAttrs = computed(() => Object.fromEntries(Object.entries(attrs).filter(([key]) => !['ViewChangeStarted', 'ViewChangeCompleted'].includes(key))))
const { t } = useI18n()
const value = (property: keyof typeof props) => resolveXamlValue(props[property], instance)
const isEnabled = computed(() => value('IsEnabled') !== false), canChangeViews = computed(() => value('CanChangeViews') !== false)
const isTabStop = computed(() => value('IsTabStop') === true), zoomButtonEnabled = computed(() => value('IsZoomOutButtonEnabled') === true)
const zoomMode = computed(() => value('ScrollViewer.ZoomMode'))
const rootRef = ref<HTMLElement>(), manipulatedRef = ref<HTMLElement>(), zoomedInPresenterRef = ref<HTMLElement>(), zoomedOutPresenterRef = ref<HTMLElement>()
const isZoomedIn = ref(value('IsZoomedInViewActive') !== false), isChangingView = ref(false), isZoomOutButtonVisible = ref(false)
type ZoomFrame = { factor: number; x: number; y: number }
const gestureFrame = ref<ZoomFrame | null>(null), transitionFrame = ref<ZoomFrame | null>(null)
const restingFrame = (zoomedIn: boolean): ZoomFrame => ({ factor: zoomedIn ? 1 : .5, x: 0, y: 0 })
const length = (input: unknown) => input === '' || input == null ? undefined : Number.isFinite(Number(input)) ? `${Number(input)}px` : String(input)
const thickness = (input: unknown) => {
  const parts = String(input ?? 0).split(',').map(length)
  return parts.length === 4 ? `${parts[1]} ${parts[2]} ${parts[3]} ${parts[0]}` : parts.length === 2 ? `${parts[1]} ${parts[0]}` : parts[0]
}
const rootStyle = computed<CSSProperties>(() => ({
  width: length(value('Width')), height: length(value('Height')), minWidth: length(value('MinWidth')), maxWidth: length(value('MaxWidth')),
  minHeight: length(value('MinHeight')), maxHeight: length(value('MaxHeight')), margin: thickness(value('Margin')),
  touchAction: zoomMode.value === 'Enabled' ? 'none' : 'pan-x pan-y'
}))
const surfaceStyle = computed<CSSProperties>(() => ({ ...resolveBrushStyle(value('Background'), instance), borderColor: String(value('BorderBrush')),
  borderWidth: thickness(value('BorderThickness')), padding: thickness(value('Padding')) }))
// Direct manipulation shares one surface. During a view switch the calendar
// transition animates the two presenters against the destination viewport.
const zoomFrame = computed(() => transitionFrame.value ?? gestureFrame.value ?? restingFrame(isZoomedIn.value))
const frameTransform = (frame: ZoomFrame) => `translate(${frame.x}px, ${frame.y}px) scale(${frame.factor * 2})`
const manipulatedStyle = computed<CSSProperties>(() => ({ transform: frameTransform(zoomFrame.value) }))
const nodes = computed(() => {
  const result: Record<string, VNode[]> = { ZoomedInView: [], ZoomedOutView: [] }
  const visit = (children: VNode[]) => {
    for (const node of children) {
      if (node.type === Fragment && Array.isArray(node.children)) { visit(node.children as VNode[]); continue }
      const marker = (node.type as { __semanticZoomProperty?: string })?.__semanticZoomProperty
      if (!marker) continue
      const content = node.children as { default?: () => VNode[] } | null
      result[marker] = normalizeXamlNodes(content?.default?.() ?? [], instance)
    }
  }
  visit(slots.default?.() ?? [])
  return result
})
const viewApis = { ZoomedInView: shallowRef<SemanticView>(), ZoomedOutView: shallowRef<SemanticView>() }
const outlet = (name: 'ZoomedInView' | 'ZoomedOutView') => defineComponent({
  name: `SemanticZoom${name}Presenter`, setup() {
    const setView = (value: unknown) => {
      const api = value as SemanticView | null
      viewApis[name].value = api && (api.StartViewChangeFrom || api.StartViewChangeTo) ? api : undefined
    }
    return () => {
      const children = nodes.value[name].length ? nodes.value[name] : props[name] ? [h(props[name])] : []
      return h(Fragment, children.map((child, index) => index === 0 ? cloneVNode(child, { ref: setView }, true) : child))
    }
  }
})
const ZoomedInOutlet = outlet('ZoomedInView'), ZoomedOutOutlet = outlet('ZoomedOutView')
const ControlTemplate = defineComponent({ name: 'ControlTemplate', setup() { return () => null } })
const ScrollContentPresenter = defineComponent({ name: 'ScrollContentPresenter', setup() { return () => null } })
const view = (zoomedIn: boolean): SemanticView | undefined => {
  const api = viewApis[zoomedIn ? 'ZoomedInView' : 'ZoomedOutView'].value
  if (api) return api
  const presenter = (zoomedIn ? zoomedInPresenterRef : zoomedOutPresenterRef).value
  for (const element of Array.from(presenter?.querySelectorAll('*') ?? [])) {
    const exposed = (element as HTMLElement & { __vueParentComponent?: { exposed?: SemanticView } }).__vueParentComponent?.exposed
    if (exposed && (exposed.StartViewChangeFrom || exposed.StartViewChangeTo)) return proxyRefs(exposed)
  }
  return undefined
}
let takeFocusAtCompletion = false
const sender = { get IsZoomedInViewActive() { return isZoomedIn.value }, ToggleActiveView: (request?: Request) => changeView(!isZoomedIn.value, request),
  HasFocus: () => !!rootRef.value?.contains(document.activeElement) || takeFocusAtCompletion && document.activeElement === document.body,
  StartBringIntoView: () => rootRef.value?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }
let sequence = 0, animations: Animation[] = [], queued: { target: boolean; request?: Request } | undefined
let releaseGesture: (() => void) | undefined, gestureTransitionActive = false
let finishPreviousChange: ((interrupted?: boolean) => void) | undefined
let buttonTimer: ReturnType<typeof setTimeout> | undefined
const duration = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : 167
const cancelAnimations = () => { for (const animation of animations) animation.cancel(); animations = [] }
let idleSnap: Animation | undefined
const stopIdleSnap = () => { idleSnap?.cancel(); idleSnap = undefined }
// Snap a subthreshold gesture back without performing a view transition.
const animateViewport = (from: ZoomFrame, to: ZoomFrame) =>
  manipulatedRef.value?.animate([{ transform: frameTransform(from) }, { transform: frameTransform(to) }],
    { duration: 250, easing: 'cubic-bezier(0.1,0.9,0.2,1)', fill: 'both' })
const snapWithoutViewChange = (frame: ZoomFrame) => {
  stopIdleSnap()
  if (!duration()) return
  const animation = idleSnap = animateViewport(frame, restingFrame(isZoomedIn.value))
  if (animation) void animation.finished.then(() => { if (idleSnap === animation) stopIdleSnap() }, () => undefined)
}
const location = (element?: HTMLElement, item: unknown = null): Location => {
  const root = rootRef.value?.getBoundingClientRect(), bounds = element?.getBoundingClientRect()
  return { Item: item, Bounds: { X: bounds && root ? bounds.left - root.left : 0, Y: bounds && root ? bounds.top - root.top : 0, Width: bounds?.width ?? 0, Height: bounds?.height ?? 0 } }
}
const hideButton = () => { clearTimeout(buttonTimer); buttonTimer = undefined; isZoomOutButtonVisible.value = false }
const syncViews = () => {
  for (const zoomedIn of [true, false]) {
    const adapter = view(zoomedIn)
    if (adapter) { adapter.SemanticZoomOwner = sender; adapter.IsZoomedInView = zoomedIn; adapter.IsActiveView = zoomedIn === isZoomedIn.value }
  }
}
const changeView = (target: boolean, request?: Request) => {
  if (!canChangeViews.value || !isEnabled.value) return false
  if (target === isZoomedIn.value) return false
  let previousOpacity: Map<HTMLElement, number> | undefined
  if (isChangingView.value) {
    if (!gestureTransitionActive || !request?.Gesture) { queued = { target, request }; return true }
    // WinUI can cross the reverse threshold without releasing the fingers.
    // Continue from the current fade instead of flashing either endpoint.
    previousOpacity = new Map()
    for (const presenter of [zoomedInPresenterRef.value, zoomedOutPresenterRef.value]) {
      if (presenter) previousOpacity.set(presenter, Number(getComputedStyle(presenter).opacity))
    }
    sequence++
    releaseGesture?.(); releaseGesture = undefined
    finishPreviousChange?.(true)
  }
  hideButton()
  const sourceIsZoomedIn = isZoomedIn.value
  stopIdleSnap()
  const startFrame = gestureFrame.value ?? zoomFrame.value, endFrame = restingFrame(target)
  transitionFrame.value = endFrame
  gestureTransitionActive = request?.Gesture === true
  // Native wheel input uses the pointer to pick the group, but the API-driven
  // BringIntoViewport transition still settles around the viewport center.
  const sourcePresenter = (sourceIsZoomedIn ? zoomedInPresenterRef : zoomedOutPresenterRef).value
  const targetPresenter = (target ? zoomedInPresenterRef : zoomedOutPresenterRef).value
  const source = view(sourceIsZoomedIn), destination = view(target)
  const args: ViewChangedArgs = { IsSourceZoomedInView: sourceIsZoomedIn,
    SourceItem: location(request?.OriginalSource ?? sourcePresenter, request?.Item), DestinationItem: location(targetPresenter) }
  args.SourceItem.ZoomPoint = request?.ZoomPoint
  takeFocusAtCompletion = !!rootRef.value?.contains(document.activeElement)
  source?.InitializeViewChange?.(); destination?.InitializeViewChange?.()
  source?.StartViewChangeFrom?.(args.SourceItem, args.DestinationItem)
  destination?.StartViewChangeTo?.(args.SourceItem, args.DestinationItem)
  isChangingView.value = true
  const activeSequence = ++sequence
  emit('ViewChangeStarted', sender, args); resolveXamlHandler(attrs.ViewChangeStarted, instance)?.(sender, args)
  isZoomedIn.value = target
  emit('update:IsZoomedInViewActive', target); updateXamlBinding(props.IsZoomedInViewActive, target, instance)
  syncViews(); destination?.MakeVisible?.(args.DestinationItem)
  const finish = (interrupted = false) => {
    finishPreviousChange = undefined
    cancelAnimations()
    if (!interrupted) { gestureFrame.value = null; transitionFrame.value = null; gestureTransitionActive = false; isChangingView.value = false }
    source?.CompleteViewChangeFrom?.(args.SourceItem, args.DestinationItem)
    if (!interrupted) destination?.CompleteViewChangeTo?.(args.SourceItem, args.DestinationItem)
    source?.CompleteViewChange?.(); destination?.CompleteViewChange?.()
    takeFocusAtCompletion = false
    emit('ViewChangeCompleted', sender, args); resolveXamlHandler(attrs.ViewChangeCompleted, instance)?.(sender, args)
    const pending = queued; queued = undefined
    if (pending && !interrupted) changeView(pending.target, pending.request)
  }
  finishPreviousChange = finish
  void nextTick().then(async () => {
    if (activeSequence !== sequence) return
    destination?.MakeVisible?.(args.DestinationItem)
    cancelAnimations()
    if (sourcePresenter && targetPresenter) {
      // Normalize the source and destination to one visual scale despite the
      // two resting scales on the underlying gesture surface.
      const sourceBase = sourceIsZoomedIn ? .5 : 1
      const targetBase = target ? .5 : 1
      animations = animateCalendarViewTransition(sourcePresenter, targetPresenter, {
        zoomOut: !target,
        outgoingScale: sourceBase * restingFrame(sourceIsZoomedIn).factor / endFrame.factor,
        incomingScale: targetBase,
        outgoingStartScale: sourceBase * startFrame.factor / endFrame.factor,
        outgoingStartOpacity: previousOpacity?.get(sourcePresenter),
        incomingStartOpacity: previousOpacity?.get(targetPresenter),
        outgoingStartX: startFrame.x / (endFrame.factor * 2),
        outgoingStartY: startFrame.y / (endFrame.factor * 2)
      })
      await Promise.allSettled(animations.map(animation => animation.finished))
      if (activeSequence !== sequence) return
      if (animations.length && request?.Gesture && pointers.size >= 2) await new Promise<void>(resolve => { releaseGesture = resolve })
    }
    if (activeSequence !== sequence) return
    finish()
  })
  return true
}
const onSemanticZoomRequest = (event: Event) => { if (changeView(!isZoomedIn.value, (event as CustomEvent<Request>).detail)) event.stopPropagation() }
const showButton = (event: PointerEvent) => {
  if (event.pointerType === 'touch' || !zoomButtonEnabled.value || !isZoomedIn.value || !isEnabled.value || isChangingView.value) return
  isZoomOutButtonVisible.value = true; clearTimeout(buttonTimer); buttonTimer = setTimeout(hideButton, duration() + 3000)
}
const pointers = new Map<number, { x: number; y: number }>()
let pinchDistance = 0, pinchStart = 1
let pinchAnchor = { x: 0, y: 0 }
const pinchGeometry = () => {
  const [a, b] = [...pointers.values()]
  return a && b ? { distance: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : null
}
const resetGesture = () => {
  const ids = [...pointers.keys()]
  if (isChangingView.value && gestureFrame.value) transitionFrame.value = gestureFrame.value
  pointers.clear(); gestureFrame.value = null; pinchDistance = 0; stopIdleSnap()
  releaseGesture?.(); releaseGesture = undefined
  for (const id of ids) if (rootRef.value?.hasPointerCapture?.(id)) rootRef.value.releasePointerCapture(id)
}
const onPointerDown = (event: PointerEvent) => {
  if (!isEnabled.value || !canChangeViews.value || zoomMode.value === 'Disabled' || event.pointerType === 'mouse') return
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
  if (pointers.size === 2) {
    stopIdleSnap()
    const geometry = pinchGeometry()
    if (!geometry) return
    pinchDistance = geometry.distance; pinchStart = isZoomedIn.value ? 1 : .5
    pinchAnchor = geometry
    for (const id of pointers.keys()) rootRef.value?.setPointerCapture?.(id)
  }
}
const onPointerMove = (event: PointerEvent) => {
  showButton(event)
  if (!pointers.has(event.pointerId)) return
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
  if (!pinchDistance || isChangingView.value && !gestureTransitionActive || pointers.size !== 2) return
  const geometry = pinchGeometry(), bounds = manipulatedRef.value?.parentElement?.getBoundingClientRect()
  if (!geometry || !bounds) return
  const factor = Math.max(.5, Math.min(1, pinchStart * geometry.distance / pinchDistance))
  const centerX = bounds.left + bounds.width / 2, centerY = bounds.top + bounds.height / 2
  // Keep the gesture's original content point under the moving midpoint.
  // Applying the origin only at the semantic threshold makes the whole surface jump.
  const ratio = factor / pinchStart
  gestureFrame.value = { factor, x: geometry.x - centerX - (pinchAnchor.x - centerX) * ratio,
    y: geometry.y - centerY - (pinchAnchor.y - centerY) * ratio }
  event.preventDefault()
  const ZoomPoint = { X: geometry.x, Y: geometry.y }
  // UpdateThresholds in SemanticZoom_Partial.cpp: each starting side
  // selects its own threshold pair, with hysteresis against ping-pong.
  const fromIn = pinchStart === 1
  if (isZoomedIn.value && factor < (fromIn ? .90 : .55)) changeView(false, { ZoomPoint, Gesture: true })
  else if (!isZoomedIn.value && factor > (fromIn ? .95 : .60)) changeView(true, { ZoomPoint, Gesture: true })
}
const onPointerEnd = (event: PointerEvent) => {
  pointers.delete(event.pointerId)
  if (rootRef.value?.hasPointerCapture?.(event.pointerId)) rootRef.value.releasePointerCapture(event.pointerId)
  if (pointers.size < 2) {
    pinchDistance = 0
    releaseGesture?.(); releaseGesture = undefined
    if (!isChangingView.value && gestureFrame.value) {
      const from = gestureFrame.value
      gestureFrame.value = null
      snapWithoutViewChange(from)
    }
  }
}
const onLegacyTouch = (event: TouchEvent) => { if (zoomMode.value === 'Enabled' && (pointers.size > 1 || isChangingView.value)) { event.stopPropagation(); event.preventDefault() } }
const onWheel = (event: WheelEvent) => { if (event.ctrlKey && zoomMode.value !== 'Disabled' && event.deltaY && changeView(event.deltaY < 0, { ZoomPoint: { X: event.clientX, Y: event.clientY } })) { event.preventDefault(); event.stopPropagation() } }
const onKeyDown = (event: KeyboardEvent) => {
  if (!event.ctrlKey || event.altKey || event.metaKey) return
  const zoomOut = ['-', '_'].includes(event.key) || event.code === 'NumpadSubtract', zoomIn = ['+', '='].includes(event.key) || event.code === 'NumpadAdd'
  if ((zoomIn || zoomOut) && changeView(zoomIn)) { event.preventDefault(); event.stopPropagation() }
}
provide(xamlScopeKey, {
  ZoomOutButton_Click: () => changeView(false), get templateIsEnabled() { return isEnabled.value }, get zoomOutLabel() { return t('text.zoom-out') },
  get templateHorizontalScrollMode() { return value('ScrollViewer.HorizontalScrollMode') }, get templateVerticalScrollMode() { return value('ScrollViewer.VerticalScrollMode') },
  get templateHorizontalRailEnabled() { return value('ScrollViewer.IsHorizontalRailEnabled') }, get templateVerticalRailEnabled() { return value('ScrollViewer.IsVerticalRailEnabled') }
})
watch(() => value('IsZoomedInViewActive'), target => { if (typeof target === 'boolean') changeView(target) })
watch([isEnabled, canChangeViews, zoomButtonEnabled], () => { if (!isEnabled.value || !canChangeViews.value) { resetGesture(); queued = undefined }; if (!zoomButtonEnabled.value || !isEnabled.value) hideButton() })
onMounted(() => { syncViews(); window.addEventListener('blur', resetGesture) })
onBeforeUnmount(() => { sequence++; cancelAnimations(); hideButton(); resetGesture(); window.removeEventListener('blur', resetGesture) })
defineExpose({ ToggleActiveView: sender.ToggleActiveView, StartBringIntoView: sender.StartBringIntoView,
  IsZoomedInViewActive: computed({ get: () => isZoomedIn.value, set: target => { changeView(target) } }),
  ZoomedInView: computed(() => view(true)), ZoomedOutView: computed(() => view(false)) })
</script>

<style scoped>
.win-semantic-zoom { position: relative; display: block; box-sizing: border-box; width: 100%; height: 100%; min-width: 0; min-height: 0; overflow: hidden; isolation: isolate; touch-action: pan-x pan-y; }
.semantic-zoom-scroll-viewer { position: absolute; inset: 0; width: 100%; height: 100%; }
.semantic-zoom-scroll-viewer :deep(.scroll-content) { width: 100%; height: 100%; min-height: 100%; }
.semantic-zoom-surface { position: relative; display: grid; grid-template-columns: minmax(0,1fr); grid-template-rows: minmax(0,1fr); width: 100%; height: 100%; min-width: 0; min-height: 0; box-sizing: border-box; overflow: hidden; border: 0 solid transparent; }
.semantic-zoom-manipulated { display: grid; grid-area: 1 / 1; grid-template: minmax(0, 1fr) / minmax(0, 1fr); min-width: 0; min-height: 0; transform-origin: center; }
.zoomed-in-presenter { transform: scale(.5); }
.is-changing-view .semantic-zoom-manipulated { will-change: transform; }
.semantic-zoom-presenter { position: relative; grid-area: 1 / 1; width: 100%; height: 100%; box-sizing: border-box; min-width: 0; min-height: 0; overflow: hidden; opacity: 0; visibility: hidden; pointer-events: none; transform-origin: center; }
.win-semantic-zoom :deep(.semantic-zoom-view-changing .scrollbar) { visibility: hidden; }
.semantic-zoom-presenter :deep(.win-grid-view), .semantic-zoom-presenter :deep(.win-list-view) { width: 100%; height: 100%; min-width: 0; min-height: 0; }
.zoomed-in .zoomed-in-presenter, .zoomed-out .zoomed-out-presenter { opacity: 1; visibility: visible; pointer-events: auto; }
.is-changing-view .semantic-zoom-presenter { visibility: visible; pointer-events: none; will-change: opacity, transform; }
.win-semantic-zoom :deep(.zoom-out-button) { position: absolute; right: 0; bottom: 0; z-index: 2; min-width: 12px; min-height: 12px; opacity: 0; visibility: hidden; pointer-events: none; transition: opacity 167ms linear; }
.win-semantic-zoom :deep(.zoom-out-button.visible) { opacity: 1; visibility: visible; pointer-events: auto; }
.is-disabled { pointer-events: none; }
@media (prefers-reduced-motion: reduce) { .win-semantic-zoom :deep(.zoom-out-button) { transition: none; } }
</style>
