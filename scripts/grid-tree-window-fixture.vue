<script setup>
import { ref } from 'vue'
const mode = new URLSearchParams(location.search).get('mode') || 'grid'
const grid = ref(null), tree = ref(null)
const items = Array.from({length: 1500}, (_, i) => 'Item ' + i)
const treeItems = [{Content:'Root',IsExpanded:true,Children:items.map(Content=>({Content}))}]
window.virtualFixture = {mode,grid,tree,items,treeItems}
</script>
<template><Page>
<GridView v-if="mode.startsWith('grid')" ref="grid" class="test-grid" Width="650" Height="400" :ItemsSource="items" :CanDragItems="mode==='grid-drag'">
 <GridView.ItemsPanel><ItemsPanelTemplate><ItemsWrapGrid ItemWidth="100" ItemHeight="60"/></ItemsPanelTemplate></GridView.ItemsPanel>
</GridView>
<TreeView v-else ref="tree" class="test-tree" Width="650" Height="400" :RootNodes="treeItems" :CanDragItems="mode==='tree-drag'" :CanReorderItems="mode==='tree-drag'" :AllowDrop="mode==='tree-drag'"/>
</Page></template>

