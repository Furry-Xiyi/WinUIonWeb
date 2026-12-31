<script setup>
import {ref} from 'vue'
const rows=ref(['old1','old2']),replacement=ref(false),gridItems=ref(['g1']),enabled=ref(true)
const add=()=>{rows.value=['new1','new2',...rows.value];replacement.value=true;gridItems.value=['g2',...gridItems.value]}
const direct={Kind:'TransitionCollection',Children:[{Kind:'EntranceThemeTransition',FromHorizontalOffset:21,IsStaggeringEnabled:false}]}
</script>
<template><Page><StackPanel Spacing="10">
 <Button id="add" @Click="add">Add</Button>
 <Button id="off" @Click="enabled=false">Off</Button>
 <StackPanel id="list" Spacing="8">
  <StackPanel.ChildrenTransitions v-if="enabled">
   <TransitionCollection>
    <EntranceThemeTransition FromHorizontalOffset="34" FromVerticalOffset="9" IsStaggeringEnabled="True"/>
    <RepositionThemeTransition IsStaggeringEnabled="True"/>
   </TransitionCollection>
  </StackPanel.ChildrenTransitions>
  <Border v-for="row in rows" :id="row" :key="row" Width="140" Height="40" Background="Blue"/>
 </StackPanel>
 <Border id="host" Width="200" Height="50">
  <Border.ChildTransitions><TransitionCollection><EntranceThemeTransition FromHorizontalOffset="22"/></TransitionCollection></Border.ChildTransitions>
  <Border v-if="!replacement" key="old" id="old-child" Background="Red" Width="120" Height="40"/>
  <Border v-else key="new" id="new-child" Background="Green" Width="120" Height="40"/>
 </Border>
 <Grid id="grid" :ChildrenTransitions="direct" RowDefinitions="Auto,Auto">
  <Border v-for="(row,index) in gridItems" :key="row" :id="row" :Grid.Row="index" Width="100" Height="40" Background="Purple"/>
 </Grid>
</StackPanel></Page></template>
