import { computed, ref, type Ref } from 'vue'

// Popup lists are bounded; keep a generous overscan and move the realized
// window only once the viewport approaches an edge. Logical indices stay
// independent of the materialized buttons.
export function usePopupRows<T>(items: Ref<T[]>, enabled: Ref<boolean>, height: Ref<number>) {
  const start = ref(0)
  const end = ref(64)
  const range = computed(() => enabled.value
    ? { start: Math.min(start.value, Math.max(0, items.value.length - 1)), end: Math.min(items.value.length, end.value) }
    : { start: 0, end: items.value.length })
  const rows = computed(() => items.value.slice(range.value.start, Math.max(range.value.start, range.value.end))
    .map((item, i) => ({ item, index: i + range.value.start })))
  const before = computed(() => enabled.value ? range.value.start * height.value : 0)
  const after = computed(() => enabled.value ? Math.max(0, items.value.length - Math.max(range.value.start, range.value.end)) * height.value : 0)
  function update(offset: number, viewport: number, force = false) {
    if (!enabled.value) return
    const first = Math.max(0, Math.min(Math.floor((offset - 4) / height.value), items.value.length - Math.ceil(viewport / height.value)))
    const last = Math.min(items.value.length, Math.ceil((offset + Math.max(viewport, height.value) - 4) / height.value))
    if (!force && first >= start.value + (start.value ? 8 : 0) && last <= end.value - (end.value < items.value.length ? 8 : 0)) return
    start.value = Math.max(0, first - 24)
    end.value = Math.min(items.value.length, Math.max(last + 24, start.value + 64))
  }
  function offsetFor(index: number, offset: number, viewport: number) {
    const top = index * height.value + 4
    const bottom = top + height.value
    return Math.max(0, top < offset ? top : bottom > offset + viewport ? bottom - viewport : offset)
  }
  return { rows, before, after, update, offsetFor }
}
