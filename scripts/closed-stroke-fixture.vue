<script setup>
import {ref} from 'vue'
const cap=ref('Triangle'),offset=ref(0),join=ref('Bevel'),dashes=ref('2,2')
</script>
<template><Page><StackPanel Spacing="10">
 <Button id="cap" @Click="cap='Round';join='Round'">Round</Button>
 <Button id="offset" @Click="offset=1">Offset</Button>
 <Button id="solid" @Click="dashes=''">Solid</Button>
 <Rectangle id="rect" Width="160" Height="100" HorizontalAlignment="Left" Stroke="Red" StrokeThickness="8" Fill="Transparent" :StrokeDashArray="dashes" :StrokeDashCap="cap" :StrokeDashOffset="offset" :StrokeLineJoin="join" StrokeMiterLimit="3"/>
 <Ellipse id="ellipse" Width="160" Height="100" HorizontalAlignment="Left" Stroke="Red" StrokeThickness="8" Fill="Transparent" :StrokeDashArray="dashes" :StrokeDashCap="cap" :StrokeDashOffset="offset" StrokeLineJoin="Round" StrokeMiterLimit="3"/>
</StackPanel></Page></template>
