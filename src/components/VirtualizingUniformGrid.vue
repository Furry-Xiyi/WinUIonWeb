<template>
  <div ref="root" class="uniform-viewport" role="listbox" tabindex="0"
       :aria-activedescendant="activeId" :style="gridStyle" @click="selectHit" @keydown="navigate" @pointerover="hoverTile" @pointerout="leaveTile">
    <ScrollViewer ref="viewer" class="uniform-scroll-viewer" VerticalScrollBarVisibility="Auto" HorizontalScrollMode="Disabled">
      <div class="uniform-extent" :style="{ height: extent + 'px' }">
      <div class="uniform-window">
        <!-- The uniform grid already owns selection, geometry, focus and
             invocation. Realize just the ItemContainer template's paint
             parts instead of mounting a full independent XAML control for
             every recycled cell. Ordinary slot content stays reactive. -->
        <div v-for="{ item, index, position, key } in rendered" :id="id + '-' + index"
             :key="key" :style="position" class="uniform-option win-item-container" role="option" tabindex="-1"
             :aria-label="itemLabel(item)"
             :aria-selected="key === selectedKey"
             :aria-posinset="index + 1" :aria-setsize="items.length"
             :data-grid-index="index" :class="key === selectedKey ? 'SelectedNormal' : 'UnselectedNormal'">
          <div class="uniform-option-root win-item-container-root">
            <div class="uniform-option-child win-item-container-child"><slot :item="item" /></div>
            <div class="uniform-selection-visual win-item-container-selection-visual" aria-hidden="true" />
            <div class="uniform-common-visual win-item-container-common-visual" aria-hidden="true" />
          </div>
        </div>
      </div>
    </div>
    </ScrollViewer>
    <ToolTip :PlacementTarget="tipTarget" :Content="tipLabel" :IsOpen="tipOpen" Placement="Top" />
  </div>
</template>

<script setup lang="ts" generic="T">
import ToolTip from './ToolTip.vue';
import ScrollViewer from './ScrollViewer.vue';
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, useId, watch } from 'vue';

const props = defineProps<{
  items: T[]; selectedKey: string; itemKey: (item: T) => string; itemLabel: (item: T) => string;
  itemWidth: number; itemHeight: number; gap: number; padding: number;
}>();
const emit = defineEmits<{ select: [item: T] }>();
const id = useId();
const root = ref<HTMLElement>();
const viewer = ref<{ scrollViewerRef?: HTMLElement }>();
const viewport = computed(() => viewer.value?.scrollViewerRef);
const size = shallowRef({ width: 0, height: 0 });
const width = computed(() => size.value.width);
const height = computed(() => size.value.height);
const gridStyle = computed(() => ({ '--uniform-item-width': `${props.itemWidth}px`, '--uniform-item-height': `${props.itemHeight}px` }));
const stride = computed(() => props.itemHeight + props.gap);
const columns = computed(() => Math.max(1, Math.floor((width.value - 2 * props.padding + props.gap) / (props.itemWidth + props.gap))));
const rows = computed(() => Math.ceil(props.items.length / columns.value));
const extent = computed(() => 2 * props.padding + Math.max(0, rows.value * stride.value - props.gap));
// Retain a stable multi-row window while it still covers the viewport plus
// a guard row. Updating an entire realized list for every wheel/scroll event
// wastes work even when most of those cells remain visible.
const overscan = 3;
const startRow = ref(0);
const capacityRows = computed(() => Math.max(1, Math.ceil(height.value / Math.max(1, stride.value)) + 1 + overscan * 2));
const first = computed(() => startRow.value * columns.value);
const capacity = computed(() => columns.value * capacityRows.value);
const visible = computed(() => props.items.slice(first.value, first.value + capacity.value));
const selectedIndex = computed(() => props.items.findIndex(item => props.itemKey(item) === props.selectedKey));
const activeId = computed(() => selectedIndex.value >= first.value && selectedIndex.value < first.value + visible.value.length
  ? id + '-' + selectedIndex.value : undefined);
// Keep overlapping rows keyed to the data so XAML slot presenters never reuse a previous item’s child bindings.
const rendered = computed(() => visible.value.map((item, offset) => {
  const index = first.value + offset;
  return { item, index, key: props.itemKey(item), position: {
    top: props.padding + Math.floor(index / columns.value) * stride.value + "px",
    insetInlineStart: props.padding + (index % columns.value) * (props.itemWidth + props.gap) + "px"
  } };
}));
const tipTarget = shallowRef<HTMLElement | null>(null);
const tipLabel = ref("");
const tipOpen = ref(false);
let tipTimer: ReturnType<typeof setTimeout> | undefined;
let pendingTipTarget: HTMLElement | null = null;
function tileOf(target: EventTarget | null) { return target instanceof Element ? target.closest<HTMLElement>("[data-grid-index]") : null; }
function dismissTip() {
  clearTimeout(tipTimer); tipTimer = undefined; pendingTipTarget = null;
  // Scroll can move dozens of cells under a stationary pointer. Do not
  // update the Tooltip component's reactive target, shadow or geometry until
  // there actually is a tooltip to show (or one to dismiss).
  if (tipOpen.value) tipOpen.value = false;
  if (tipTarget.value) tipTarget.value = null;
}
function hoverTile(event: PointerEvent) {
  if (event.pointerType === "touch") return;
  const tile = tileOf(event.target);
  if (!tile || tile === tileOf(event.relatedTarget) || tile === pendingTipTarget) return;
  dismissTip();
  pendingTipTarget = tile;
  tipTimer = setTimeout(() => {
    tipTimer = undefined;
    if (!tile.isConnected || pendingTipTarget !== tile) return;
    tipLabel.value = tile.getAttribute("aria-label") ?? "";
    tipTarget.value = tile; tipOpen.value = true;
  }, 500);
}
function leaveTile(event: PointerEvent) {
  if (pendingTipTarget && pendingTipTarget !== tileOf(event.relatedTarget)) dismissTip();
}
let scrollFrame = 0, lastOffset = 0;
function visibleRows(offset: number) {
  const step = Math.max(1, stride.value);
  return { first: Math.max(0, Math.min(rows.value, Math.floor((offset - props.padding) / step))),
    end: Math.max(0, Math.min(rows.value, Math.ceil((offset + height.value - props.padding) / step))) };
}
function updateWindow(offset: number, force = false) {
  const range = visibleRows(offset), count = capacityRows.value;
  const safeFirst = Math.max(0, range.first - 1), safeEnd = Math.min(rows.value, range.end + 1);
  if (!force && safeFirst >= startRow.value && safeEnd <= startRow.value + count) return;
  const next = Math.max(0, Math.min(range.first - overscan, rows.value - count));
  if (next !== startRow.value) startRow.value = next;
}
function measureScroll(immediate = false) {
  const port = viewport.value;
  if (!port) return;
  const offset = port.scrollTop;
  if (offset !== lastOffset) dismissTip();
  lastOffset = offset;
  // A scrollbar jump may land outside the whole window at once. Commit it
  // immediately rather than leaving the visible region empty for a frame.
  const range = visibleRows(offset);
  if (immediate || range.first < startRow.value || range.end > startRow.value + capacityRows.value) {
    if (scrollFrame) cancelAnimationFrame(scrollFrame);
    scrollFrame = 0; updateWindow(offset, true); return;
  }
  if (scrollFrame) return;
  scrollFrame = requestAnimationFrame(() => { scrollFrame = 0; updateWindow(lastOffset); });
}
const onScroll = () => measureScroll();
let observer: ResizeObserver | undefined;
let observedPort: HTMLElement | undefined;
function attachViewport(port: HTMLElement | undefined) {
  observedPort?.removeEventListener('scroll', onScroll);
  observer?.disconnect();
  observedPort = port;
  if (!port) return;
  // The viewport has no content padding. Use its ResizeObserver box instead
  // of two per-notification layout readbacks; eager measurement is only for
  // the first attachment so initial realization precedes the first scroll.
  size.value = { width: port.clientWidth, height: port.clientHeight };
  observer?.observe(port);
  port.addEventListener('scroll', onScroll, { passive: true });
  measureScroll(true);
}
onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    if (!entry) return;
    const box = entry.contentRect;
    if (size.value.width !== box.width || size.value.height !== box.height) {
      size.value = { width: box.width, height: box.height };
      measureScroll(true);
    }
  });
  attachViewport(viewport.value);
});
watch(viewport, port => { if (observer) attachViewport(port); });
onBeforeUnmount(() => {
  dismissTip();
  if (scrollFrame) cancelAnimationFrame(scrollFrame);
  observer?.disconnect();
  observedPort?.removeEventListener("scroll", onScroll);
});
watch(() => props.items, () => {
  dismissTip();
  if (viewport.value) viewport.value.scrollTop = 0;
  measureScroll(true);
});
watch([columns, rows, stride, () => props.padding], () => measureScroll(true), { flush: 'post' });
function selectHit(event: MouseEvent) {
  dismissTip();
  const tile = tileOf(event.target);
  if (tile && viewport.value?.contains(tile)) select(Number(tile.dataset.gridIndex));
}
function select(index: number) {
  if (index < 0 || index >= props.items.length) return;
  root.value?.focus({ preventScroll: true });
  emit('select', props.items[index]!);
}
function navigate(event: KeyboardEvent) {
  const host = viewport.value;
  if (!host || !props.items.length) return;
  const rtl = getComputedStyle(host).direction === 'rtl' ? -1 : 1;
  const current = Math.max(0, selectedIndex.value);
  const page = Math.max(1, Math.floor(height.value / stride.value)) * columns.value;
  const destinations: Record<string, number> = {
    Home: 0, End: props.items.length - 1, ArrowUp: current - columns.value, ArrowDown: current + columns.value,
    ArrowLeft: current - rtl, ArrowRight: current + rtl, PageUp: current - page, PageDown: current + page
  };
  if (!(event.key in destinations)) return;
  event.preventDefault();
  const index = Math.max(0, Math.min(props.items.length - 1, destinations[event.key]!));
  const top = props.padding + Math.floor(index / columns.value) * stride.value;
  if (top < host.scrollTop) host.scrollTop = top - props.padding;
  else if (top + props.itemHeight > host.scrollTop + height.value) host.scrollTop = top + props.itemHeight + props.padding - height.value;
  measureScroll(true);
  select(index);
}
</script>

<style scoped>
.uniform-viewport { position: relative; display: grid; grid-template: minmax(0, 1fr) / minmax(0, 1fr); min-width: 0; min-height: 0; overflow: hidden; }
.uniform-scroll-viewer { min-height: 0; min-width: 0; }
.uniform-scroll-viewer :deep(.win-scroll-viewer-viewport) { overscroll-behavior: contain; overflow-anchor: none; }
.uniform-extent { position: relative; }
.uniform-window { position: absolute; inset: 0; }
.uniform-option { position: absolute; display:block; width:var(--uniform-item-width); height:var(--uniform-item-height); min-width:0; min-height:0; box-sizing:border-box; outline:none; border-radius:var(--ControlCornerRadius,4px); color:var(--TextFillColorPrimaryBrush); user-select:none; -webkit-user-drag:none; }
.uniform-option:focus-visible { outline:2px solid var(--FocusStrokeColorOuterBrush); outline-offset:1px; }
.uniform-option-root { position:relative; display:block; width:100%; height:100%; min-width:0; min-height:0; box-sizing:border-box; overflow:hidden; border-radius:inherit; background:var(--ItemContainerBackground,var(--SubtleFillColorTransparentBrush,transparent)); transition:background-color var(--faster-duration,83ms) linear; }
.uniform-option-child { position:relative; display:block; min-width:0; min-height:0; z-index:1; }
.uniform-selection-visual,.uniform-common-visual { position:absolute; inset:0; box-sizing:border-box; border-radius:inherit; pointer-events:none; }
.uniform-selection-visual { z-index:3; border:3px solid transparent; opacity:0; transition:opacity var(--faster-duration,83ms) linear,border-color var(--faster-duration,83ms) linear; }
.uniform-common-visual { z-index:2; border:var(--ItemContainerSelectedInnerThickness,1px) solid var(--ItemContainerBorderBrush,var(--SubtleFillColorTransparentBrush,transparent)); transition:inset var(--faster-duration,83ms) linear,border-color var(--faster-duration,83ms) linear; }
.uniform-option[aria-selected="true"] .uniform-option-root { background:var(--ItemContainerSelectedBackground,var(--SubtleFillColorTransparentBrush,transparent)); }
.uniform-option[aria-selected="true"] .uniform-selection-visual { opacity:1; border-color:var(--ItemContainerSelectionVisualBackground,var(--AccentFillColorDefaultBrush)); }
.uniform-option[aria-selected="true"] .uniform-common-visual { inset:var(--ItemContainerSelectedInnerMargin,2px); border-color:var(--ItemContainerSelectedInnerBorderBrush,var(--ControlSolidFillColorDefaultBrush,#fff)); }
:global(:root:not(.winui-touch-input)) .uniform-option[aria-selected="false"]:hover .uniform-option-root { background:var(--ItemContainerPointerOverBackground,var(--SubtleFillColorSecondaryBrush)); }
:global(:root:not(.winui-touch-input)) .uniform-option[aria-selected="false"]:hover .uniform-common-visual { border-color:var(--ItemContainerPointerOverBorderBrush,var(--SubtleFillColorTransparentBrush,transparent)); }
:global(:root:not(.winui-touch-input)) .uniform-option[aria-selected="true"]:hover .uniform-option-root { background:var(--ItemContainerSelectedPointerOverBackground,var(--SubtleFillColorSecondaryBrush)); }
:global(:root:not(.winui-touch-input)) .uniform-option[aria-selected="true"]:hover .uniform-selection-visual { border-color:var(--ItemContainerSelectionVisualPointerOverBackground,var(--AccentFillColorDefaultBrush)); }
.uniform-option[aria-selected="false"]:active .uniform-option-root { background:var(--ItemContainerPressedBackground,var(--SubtleFillColorTertiaryBrush)); }
.uniform-option[aria-selected="false"]:active .uniform-common-visual { border-color:var(--ItemContainerPressedBorderBrush,var(--SubtleFillColorTransparentBrush,transparent)); }
.uniform-option[aria-selected="true"]:active .uniform-option-root { background:var(--ItemContainerSelectedPressedBackground,var(--SubtleFillColorTertiaryBrush)); }
.uniform-option[aria-selected="true"]:active .uniform-selection-visual { border-color:var(--ItemContainerSelectionVisualPressedBackground,var(--AccentFillColorDefaultBrush)); }
@media (prefers-reduced-motion:reduce) { .uniform-option-root,.uniform-selection-visual,.uniform-common-visual { transition-duration:0ms; } }
.uniform-viewport:focus-visible { outline: 2px solid var(--TextFillColorPrimaryBrush); outline-offset: -2px; }
</style>
