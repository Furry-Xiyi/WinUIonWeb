<script setup>
import {ref} from 'vue'
const middle=ref(true)
</script>
<template><Page><StackPanel Spacing="10">
 <Button id="move" @Click="middle=!middle">Move</Button>
 <StackPanel Orientation="Horizontal" HorizontalAlignment="Left">
  <Rectangle Width="75" Height="75" Fill="Green" v-if="middle"/>
  <Rectangle id="rect" Width="75" Height="75" Fill="Blue"><Rectangle.Transitions><TransitionCollection><RepositionThemeTransition/></TransitionCollection></Rectangle.Transitions></Rectangle>
  <Ellipse id="ellipse" Width="75" Height="75" Fill="Blue"><Ellipse.Transitions><TransitionCollection><RepositionThemeTransition/></TransitionCollection></Ellipse.Transitions></Ellipse><Line id="line" X1="0" Y1="2" X2="60" Y2="60" Stroke="Red" StrokeThickness="4" Width="75" Height="75"><Line.Transitions><TransitionCollection><RepositionThemeTransition/></TransitionCollection></Line.Transitions></Line>
 </StackPanel>
</StackPanel></Page></template>
