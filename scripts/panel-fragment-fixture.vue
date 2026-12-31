<template>
  <PagerControl id="pager" DisplayMode="ButtonPanel" :NumberOfPages="12" :SelectedPageIndex="index" :ButtonPanelAlwaysShowFirstLastPageIndex="true" @update:SelectedPageIndex="index = $event" />
  <component v-for="([name, panel]) in panels" :key="name" :is="panel" :id="name" Orientation="Horizontal" Width="800" Height="80" v-bind="name === 'variable' ? { ItemWidth: 50, ItemHeight: 36 } : {}">
    <template v-for="n in items" :key="typeof n === 'number' ? n : 'gap'">
      <Button v-if="typeof n === 'number'" :Content="n" :data-panel-item="n" />
      <FontIcon v-else Glyph="&#xE712;" data-panel-item="gap" />
    </template>
    <template v-for="n in others" :key="n">
      <Button v-if="n > 0" :Content="'B' + n" :data-panel-item="'B' + n" />
    </template>
  </component>
</template>
<script setup>
import { ref, markRaw } from 'vue'
import { StackPanel, LayoutPanel, WrapPanel, VariableSizedWrapGrid, Grid, Canvas, RelativePanel, Button, FontIcon, PagerControl } from '../dist-lib/index.js'
const panels = Object.entries({ stack: StackPanel, layout: LayoutPanel, wrap: WrapPanel, variable: VariableSizedWrapGrid, grid: Grid, canvas: Canvas, relative: RelativePanel }).map(([n,p])=>[n,markRaw(p)])
const index = ref(0), items = ref([1,2,3,4,5,'gap',12]), others = ref([1,2])
window.change = (next) => { items.value = next ? [1,'gap',8,9,10,11,12] : [1,2,3,4,5,'gap',12]; others.value = next ? [2,1] : [1,2] }
</script>


