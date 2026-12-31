<script setup>
import {ref,h} from 'vue'
import {DataTemplate,TextBlock} from '../src/index.ts'
const items=ref([{name:'Alpha',detail:'First',alternate:'A',special:false},{name:'Beta',detail:'Second',alternate:'B',special:true}])
const selected=ref(null),display=ref(null),inline=ref(null),content=ref('Initial')
const standard=h(DataTemplate,{}, {default:()=>h(TextBlock,{Text:'{Binding detail}',class:'standard'})})
const special=h(DataTemplate,{}, {default:()=>h(TextBlock,{Text:'{Binding detail}',class:'special'})})
const selector={SelectTemplate:item=>item.special?special:standard}
</script>
<template><Page><StackPanel Spacing="10">
 <Button id="change" @Click="items[0].special=true;items[0].detail='Changed';display.DisplayMemberPath='alternate';content='Updated'">Change</Button>
 <Button id="replace" @Click="selected.ItemTemplateSelector=()=>standard;inline.Content='Replaced'">Replace</Button>
 <Pivot id="selected" ref="selected" :ItemsSource="items" :ItemTemplateSelector="selector" Height="110">
  <Pivot.HeaderTemplate><DataTemplate><TextBlock Text="{Binding name}"/></DataTemplate></Pivot.HeaderTemplate>
 </Pivot>
 <Pivot id="display" ref="display" :ItemsSource="items" DisplayMemberPath="name" Height="110"/>
 <Pivot id="inline-pivot" Height="110"><PivotItem ref="inline" Header="Native" :Content="content"><PivotItem.ContentTransitions><TransitionCollection><ContentThemeTransition HorizontalOffset="50"/></TransitionCollection></PivotItem.ContentTransitions><PivotItem.ContentTemplate><DataTemplate><TextBlock Text="{Binding}"/></DataTemplate></PivotItem.ContentTemplate></PivotItem></Pivot>
</StackPanel></Page></template>
