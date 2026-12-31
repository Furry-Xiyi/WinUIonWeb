<template>
  <main>
    <div id="plain" v-acrylic-brush="{ background: '#fff' }">Plain</div>
    <div v-if="mounted" id="scroll" class="host" v-acrylic-brush="active ? brush : { background: '#fff' }">
      <div class="content">{{ revision }}</div>
    </div>
    <div id="absolute" class="host absolute" v-acrylic-brush="brush">{{ revision }}</div>
    <div id="host-backdrop" class="host" v-acrylic-brush.host-backdrop="brush">{{ revision }}</div>
    <div id="native" class="host" />
  </main>
</template>

<script setup lang="ts">
import { onMounted, onBeforeUnmount, reactive, ref } from 'vue'
import { vAcrylicBrush, createAcrylicInAppLayer } from '../src/components/acrylicBrushVisual'

const brush = reactive<Record<string, string>>({
  '--acrylic-tint': 'rgba(40, 80, 120, 0.4)', '--acrylic-luminosity': 'rgba(100, 120, 140, 0.5)',
  '--acrylic-fallback': '#765432', '--acrylic-fallback-opacity': '0', '--acrylic-opaque': '0',
  '--acrylic-noise-opacity': '0', '--acrylic-brush-opacity': '1',
  '--acrylic-fallback-duration': '35ms', '--acrylic-tint-duration': '35ms'
})
const revision = ref(0), active = ref(true), mounted = ref(true)
let native: ReturnType<typeof createAcrylicInAppLayer> | undefined
onMounted(() => {
  native = createAcrylicInAppLayer(document.getElementById('native')!, brush)
  Object.assign(window, { acrylicFixture: {
    bump: () => revision.value++,
    change: (key: string, value: string) => { brush[key] = value; revision.value++; native?.update(brush) },
    remove: () => { active.value = false }, restore: () => { active.value = true },
    unmount: () => { mounted.value = false }, disposeNative: () => native?.dispose()
  } })
})
onBeforeUnmount(() => native?.dispose())
</script>

<style>
  main { position: relative; width: 600px; height: 500px; background: #acb; }
  .host { box-sizing: border-box; margin: 8px; width: 160px; height: 100px; border-radius: 17px; overflow: auto; }
  .absolute { position:absolute; top: 0; left: 180px; }
  .content { width: 400px; height: 300px; }
</style>
