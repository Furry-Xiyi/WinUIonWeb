<template>
  <span class="win-copy-feedback-icon" aria-hidden="true" :style="{ width: size + 'px', height: size + 'px' }" :data-copy-playing="playing">
    <span class="win-copy-feedback-layer" :style="layerStyle(copyLayer)">
      <slot>
        <svg viewBox="0 0 24 24" focusable="false"><path :d="copyLayer.path" transform="translate(12 12)" /></svg>
      </slot>
    </span>
    <span class="win-copy-feedback-layer" :style="layerStyle(checkLayer)">
      <svg viewBox="0 0 24 24" focusable="false"><path :d="checkLayer.path" transform="translate(12 12)" /></svg>
    </span>
  </span>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { copyFeedbackDuration, sampleCopyFeedback } from './copyFeedbackAnimation'
const props = withDefaults(defineProps<{ sequence?: number; size?: number }>(), { sequence: 0, size: 16 })
const elapsed = ref(0)
const playing = ref(false)
const layers = computed(() => sampleCopyFeedback(elapsed.value))
const checkLayer = computed(() => layers.value[0]!)
const copyLayer = computed(() => layers.value[1]!)
const layerStyle = (layer: ReturnType<typeof sampleCopyFeedback>[number]) =>
  ({ opacity: layer.opacity, transform: 'scale(' + layer.scale + ')' })
let raf = 0
let timer = 0
function stop() {
  if (raf) cancelAnimationFrame(raf)
  if (timer) window.clearTimeout(timer)
  raf = timer = 0
  elapsed.value = 0
  playing.value = false
}
function Play() {
  stop()
  playing.value = true
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    elapsed.value = 400
    timer = window.setTimeout(stop, 1000)
    return
  }
  const start = performance.now()
  const tick = (now: number) => {
    if (now - start >= copyFeedbackDuration) { stop(); return }
    elapsed.value = now - start
    raf = requestAnimationFrame(tick)
  }
  raf = requestAnimationFrame(tick)
}
watch(() => props.sequence, (next, previous) => { if (next !== previous) Play() })
onBeforeUnmount(stop)
defineExpose({ Play, Stop: stop })
</script>

<style scoped>
.win-copy-feedback-icon { display: inline-grid; grid-template: minmax(0, 1fr) / minmax(0, 1fr); flex: 0 0 auto; vertical-align: middle; }
.win-copy-feedback-layer { grid-area: 1 / 1; display: grid; grid-template: minmax(0, 1fr) / minmax(0, 1fr); place-items: center; min-width: 0; min-height: 0; transform-origin: center; pointer-events: none; }
.win-copy-feedback-layer svg { width: 100%; height: 100%; display: block; fill: currentColor; }
</style>
