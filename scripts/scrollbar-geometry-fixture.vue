<script setup>
import {ref} from 'vue'
const mode=ref('MouseIndicator'),value=ref(50)
window.scrollGeometry={mode,value}
</script>
<template>
  <div style="display:flex;gap:24px;padding:40px;background:#202020;min-height:700px">
    <div style="display:grid;width:320px;height:200px;background:#202020">
      <ScrollBar id="horizontal" Orientation="Horizontal" :Value="value" :Maximum="100" :ViewportSize="25" :IndicatorMode="mode" />
    </div>
    <div style="display:grid;width:200px;height:320px;background:#202020">
      <ScrollBar id="vertical" Orientation="Vertical" :Value="value" :Maximum="100" :ViewportSize="25" :IndicatorMode="mode" />
    </div>
    <StackPanel Spacing="20">
      <ScrollViewer id="viewer" Width="320" Height="180" HorizontalScrollBarVisibility="Visible" HorizontalScrollMode="Enabled" VerticalScrollBarVisibility="Visible"><Border Width="950" Height="800" Background="#202020"/></ScrollViewer>
      <ScrollView ContentOrientation="Both" id="view" Width="320" Height="180" HorizontalScrollBarVisibility="Visible" HorizontalScrollMode="Enabled" VerticalScrollBarVisibility="Visible"><Border Width="950" Height="800" Background="#202020"/></ScrollView>
    </StackPanel>
  </div>
</template>
