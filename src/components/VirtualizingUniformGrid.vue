<template>
  <div ref="root" class="uniform-viewport" role="listbox" tabindex="0"
       :aria-activedescendant="activeId" @click="selectHit" @keydown="navigate" @pointerover="hoverTile" @pointerout="leaveTile">
    <ScrollViewer ref="viewer" class="uniform-scroll-viewer" VerticalScrollBarVisibility="Auto" HorizontalScrollMode="Disabled" @wheel.stop>
      <div class="uniform-extent" :style="{ height: extent + 'px' }">
      <div class="uniform-window">
        <ItemContainer v-for="{ item, index, position } in rendered" :id="id + '-' + index"
             :key="itemKey(item)" :style="position" class="uniform-option" role="option"
             :aria-label="itemLabel(item)"
             :IsSelected="itemKey(item) === selectedKey" :Width="itemWidth" :Height="itemHeight" CornerRadius="{StaticResource ControlCornerRadius}"
             :aria-posinset="index + 1" :aria-setsize="items.length"
             :data-grid-index="index">
          <slot :item="item" />
        </ItemContainer>
      </div>
    </div>
    </ScrollViewer>
    <ToolTip :PlacementTarget="tipTarget" :Content="tipLabel" :IsOpen="tipOpen" Placement="Top" />
  </div>
</template>

<script setup lang="ts" generic="T">
import ToolTip from './ToolTip.vue';
import ScrollViewer from './ScrollViewer.vue';
import ItemContainer from './ItemContainer.vue';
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
const width = ref(0);
const height = ref(0);
const scrollTop = ref(0);
const stride = computed(() => props.itemHeight + props.gap);
const columns = computed(() => Math.max(1, Math.floor((width.value - 2 * props.padding + props.gap) / (props.itemWidth + props.gap))));
const rows = computed(() => Math.ceil(props.items.length / columns.value));
const extent = computed(() => 2 * props.padding + Math.max(0, rows.value * stride.value - props.gap));
const startRow = computed(() => Math.max(0, Math.floor((scrollTop.value - props.padding) / stride.value) - 2));
const first = computed(() => startRow.value * columns.value);
const capacity = computed(() => columns.value * (5 + Math.ceil(height.value / stride.value)));
const visible = computed(() => props.items.slice(first.value, first.value + capacity.value));
const selectedIndex = computed(() => props.items.findIndex(item => props.itemKey(item) === props.selectedKey));
const activeId = computed(() => selectedIndex.value >= first.value && selectedIndex.value < first.value + visible.value.length
  ? id + '-' + selectedIndex.value : undefined);
// Keep overlapping rows keyed to the data so XAML slot presenters never reuse a previous item’s child bindings.
const rendered = computed(() => visible.value.map((item, offset) => {
  const index = first.value + offset;
  return { item, index, position: {
    top: props.padding + Math.floor(index / columns.value) * stride.value + "px",
    insetInlineStart: props.padding + (index % columns.value) * (props.itemWidth + props.gap) + "px"
  } };
}));
const tipTarget = shallowRef<HTMLElement | null>(null);
const tipLabel = ref("");
const tipOpen = ref(false);
let tipTimer: ReturnType<typeof setTimeout> | undefined;
function tileOf(target: EventTarget | null) { return target instanceof Element ? target.closest<HTMLElement>("[data-grid-index]") : null; }
function dismissTip() { clearTimeout(tipTimer); tipOpen.value = false; tipTarget.value = null; }
function hoverTile(event: PointerEvent) {
  if (event.pointerType === "touch") return;
  const tile = tileOf(event.target);
  if (!tile || tile === tileOf(event.relatedTarget)) return;
  dismissTip();
  tipTarget.value = tile;
  tipLabel.value = tile.getAttribute("aria-label") ?? "";
  tipTimer = setTimeout(() => { if (tile.isConnected && tipTarget.value === tile) tipOpen.value = true; }, 500);
}
function leaveTile(event: PointerEvent) {
  if (tipTarget.value && tipTarget.value !== tileOf(event.relatedTarget)) dismissTip();
}
function measureScroll() {
  const offset = viewport.value?.scrollTop ?? 0;
  if (offset !== scrollTop.value) dismissTip();
  scrollTop.value = offset;
}
let observer: ResizeObserver;
onMounted(() => {
  observer = new ResizeObserver(() => {
    width.value = viewport.value!.clientWidth;
    height.value = viewport.value!.clientHeight;
    measureScroll();
  });
  const port = viewport.value;
  if (port) {
    observer.observe(port);
    port.addEventListener("scroll", measureScroll, { passive: true });
  }
});
onBeforeUnmount(() => {
  dismissTip();
  observer?.disconnect();
  viewport.value?.removeEventListener("scroll", measureScroll);
});
watch(() => props.items, () => {
  dismissTip();
  if (viewport.value) viewport.value.scrollTop = 0;
  measureScroll();
});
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
  measureScroll();
  select(index);
}
</script>

<style scoped>
.uniform-viewport { position: relative; display: grid; grid-template: minmax(0, 1fr) / minmax(0, 1fr); min-width: 0; min-height: 0; overflow: hidden; }
.uniform-scroll-viewer { min-height: 0; min-width: 0; }
.uniform-scroll-viewer :deep(.win-scroll-viewer-viewport) { overscroll-behavior: contain; overflow-anchor: none; }
.uniform-extent { position: relative; }
.uniform-window { position: absolute; inset: 0; }
.uniform-option { position: absolute; box-sizing: border-box; user-select: none; }
.uniform-viewport:focus-visible { outline: 2px solid var(--TextFillColorPrimaryBrush); outline-offset: -2px; }
</style>
