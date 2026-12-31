<script setup>
import {ref,h,markRaw} from 'vue';import {DataTemplate,TextBlock} from '../src/index.ts'
const list=ref(null),grid=ref(null),groups=ref([{Key:'One',Items:['A','B'],Special:false},{Key:'Two',Items:['C'],Special:true},{Key:'Empty',Items:[],Special:true}]),level=ref(-1)
const standard=markRaw(h(DataTemplate,{}, {default:()=>h(TextBlock,{Text:'{Binding Key}',class:'standard-group'})}))
const special=markRaw(h(DataTemplate,{}, {default:()=>h(TextBlock,{Text:'{Binding Key}',class:'special-group'})}))
const selector={SelectGroupStyleCore:(group,n)=>{level.value=n;return group.Special?{HeaderTemplateSelector:{SelectTemplate:()=>special},HidesIfEmpty:true}:{HeaderTemplate:standard}}}
const always={SelectGroupStyle:(group,n)=>({HeaderTemplate:standard,HidesIfEmpty:false})}
</script>
<template><Page><StackPanel Spacing="10">
 <Button id="change" @Click="groups[0].Special=true">Change group</Button>
 <Button id="replace" @Click="list.GroupStyleSelector=always;grid.GroupStyleSelector=always">Replace selector</Button>
 <TextBlock id="level" :Text="String(level)"/>
 <ListView id="list" ref="list" Height="210" Width="300" IsGrouped="True" :ItemsSource="groups" :GroupStyleSelector="selector"/>
 <GridView id="grid" ref="grid" Height="240" Width="380" IsGrouped="True" :ItemsSource="groups" :GroupStyleSelector="selector"/>
 <ListView id="inline" Height="150" IsGrouped="True" :ItemsSource="groups">
  <ListView.GroupStyleSelector><GroupStyleSelector :SelectGroupStyleCore="selector.SelectGroupStyleCore"/></ListView.GroupStyleSelector>
 </ListView>
 <GridView id="fallback" Height="150" IsGrouped="True" :ItemsSource="groups">
  <GridView.GroupStyle><GroupStyle HidesIfEmpty="True"><GroupStyle.HeaderTemplate><DataTemplate><TextBlock class="fallback-group" Text="{Binding Key}"/></DataTemplate></GroupStyle.HeaderTemplate></GroupStyle></GridView.GroupStyle>
 </GridView>
</StackPanel></Page></template>
