<script setup>
import {ref} from 'vue'
const outer=ref(null),inner=ref(null),parentComplete=ref(0)
window.chainFixture={outer,inner,parentComplete}
</script>
<template><Page><StackPanel Margin="25" HorizontalAlignment="Left">
 <ScrollViewer ref="outer" id="outer" Width="620" Height="420" ZoomMode="Enabled" MinZoomFactor="0.5" MaxZoomFactor="3" IsZoomInertiaEnabled="False" @DirectManipulationCompleted="parentComplete++" HorizontalScrollMode="Enabled" HorizontalScrollBarVisibility="Auto">
  <StackPanel Width="500" Height="380" Padding="12">
   <ScrollViewer ref="inner" id="inner" Width="400" Height="250" HorizontalAlignment="Left" ZoomMode="Enabled" MinZoomFactor="0.75" MaxZoomFactor="1.5" IsZoomInertiaEnabled="False" HorizontalScrollMode="Enabled" HorizontalScrollBarVisibility="Auto"><Border Width="420" Height="280" Background="{ThemeResource AccentFillColorDefaultBrush}"/></ScrollViewer>
  </StackPanel>
 </ScrollViewer>
</StackPanel></Page></template>
