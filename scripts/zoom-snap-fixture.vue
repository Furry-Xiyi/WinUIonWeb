<script setup>
import {ref} from 'vue'
const viewer=ref(null),plain=ref(null)
window.zoomFixture={viewer,plain}
</script>
<template><Page><StackPanel HorizontalAlignment="Left" Spacing="10" Margin="30">
 <ScrollViewer ref="viewer" id="snap" Width="350" Height="210" ZoomMode="Enabled" IsZoomInertiaEnabled="False" MinZoomFactor="0.5" MaxZoomFactor="3" ZoomSnapPointsType="Mandatory" HorizontalScrollMode="Enabled" HorizontalScrollBarVisibility="Auto">
  <ScrollViewer.ZoomSnapPoints><x:Double>1</x:Double><x:Double>1.5</x:Double><x:Double>2</x:Double><x:Double>2.5</x:Double></ScrollViewer.ZoomSnapPoints>
  <Border Width="400" Height="300" Background="{ThemeResource AccentFillColorDefaultBrush}"/>
 </ScrollViewer>
 <ScrollViewer ref="plain" id="plain" Width="350" Height="210" ZoomMode="Enabled" ZoomSnapPointsType="Mandatory"><Border Width="400" Height="300"/></ScrollViewer>
</StackPanel></Page></template>
