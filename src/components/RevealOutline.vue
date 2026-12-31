<template>
    <svg class="win-button-reveal-outline" aria-hidden="true" preserveAspectRatio="none">
      <defs>
        <clipPath :id="outlineId+'-corners'" clipPathUnits="userSpaceOnUse">
          <rect v-for="i in 4" :key="i" data-outline-corner-clip="" />
        </clipPath>
        <g :id="outlineId">
          <path data-outline-corners="" fill-rule="evenodd" :clip-path="'url(#'+outlineId+'-corners)'" />
          <rect v-for="i in 4" :key="i" data-outline-edge="" shape-rendering="crispEdges" />
        </g>
        <radialGradient :id="outlineId+'-light1'" data-win-reveal-outline-light="" gradientUnits="userSpaceOnUse" r="39">
          <stop offset="0" class="win-button-reveal-hotspot" /><stop offset="1" stop-opacity="0" class="win-button-reveal-hotspot" />
        </radialGradient>
        <radialGradient :id="outlineId+'-light2'" data-win-reveal-outline-light="" gradientUnits="userSpaceOnUse" r="77">
          <stop offset="0" class="win-button-reveal-ambient" /><stop offset="1" stop-opacity="0" class="win-button-reveal-ambient" />
        </radialGradient>
      </defs>
      <use :href="'#'+outlineId" class="win-button-reveal-outline-base" />
      <use :href="'#'+outlineId" :fill="'url(#'+outlineId+'-light2)'" class="win-button-reveal-outline-light" />
      <use :href="'#'+outlineId" :fill="'url(#'+outlineId+'-light1)'" class="win-button-reveal-outline-light" />
    </svg>
</template>
<script setup lang="ts">
import { getCurrentInstance } from "vue"
const outlineId = `win-button-outline-${getCurrentInstance()?.uid ?? 0}`
</script>
