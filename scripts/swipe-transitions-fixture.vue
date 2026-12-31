<script setup>
import {ref,h} from 'vue'
import {DataTemplate,TextBlock,StackPanel} from '../src/index.ts'
const swipe=ref(null),data=ref({Label:'Alpha',Special:false})
const standard=h(DataTemplate,{}, {default:()=>h(StackPanel,{}, {default:()=>h(TextBlock,{Text:'{Binding Label}',class:'normal'})})})
const special=h(DataTemplate,{}, {default:()=>h(StackPanel,{}, {default:()=>h(TextBlock,{Text:'{Binding Label}',class:'special'})})})
const selector={SelectTemplate:item=>item.Special?special:standard}
</script>
<template><Page><StackPanel Spacing="10">
 <Button id="change" @Click="data={Label:'Beta',Special:true}">Change</Button>
 <Button id="write" @Click="swipe.ContentTransitions={Kind:'ContentThemeTransition',VerticalOffset:29};swipe.Content={Label:'Gamma',Special:false}">Write</Button>
 <SwipeControl ref="swipe" :Content="data" :ContentTemplateSelector="selector" Width="300" Height="75">
  <SwipeControl.ContentTransitions><TransitionCollection><ContentThemeTransition HorizontalOffset="46"/></TransitionCollection></SwipeControl.ContentTransitions>
  <SwipeControl.RightItems><SwipeItems Mode="Reveal"><SwipeItem Text="Delete"/></SwipeItems></SwipeControl.RightItems>
 </SwipeControl>
</StackPanel></Page></template>
