<script setup>
import {ref} from 'vue'
const standalone=ref(),v=ref(50),events=ref([]),enabled=ref(true)
window.menuFixture={standalone,v,events,enabled}
const changed=(_,a)=>events.value.push(a.ScrollEventType)
</script>
<template><StackPanel Spacing="15" HorizontalAlignment="Left">
  <Border Width="300" Height="100"><ScrollBar ref="standalone" id="standalone" tabindex="0" Orientation="Horizontal" :Value="v" :IsEnabled="enabled" :Maximum="100" :ViewportSize="20" :SmallChange="3" :LargeChange="20" IndicatorMode="MouseIndicator" @Scroll="changed" lang="zh-CN"/></Border>
  <ScrollViewer id="viewer" Width="320" Height="180" HorizontalScrollBarVisibility="Visible" HorizontalScrollMode="Enabled" VerticalScrollBarVisibility="Visible"><Border Width="950" Height="800" Background="Gray"/></ScrollViewer>
  <ScrollView ContentOrientation="Both" id="view" Width="320" Height="180" HorizontalScrollBarVisibility="Visible" HorizontalScrollMode="Enabled" VerticalScrollBarVisibility="Visible"><Border Width="950" Height="800" Background="Gray"/></ScrollView>
</StackPanel></template>
