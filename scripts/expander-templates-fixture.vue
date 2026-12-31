<script setup>
import {ref,h} from 'vue'
import {DataTemplate,TextBlock} from '../src/index.ts'
const content=ref({Label:'Alpha',Important:false}),ex=ref(null)
const selector={SelectTemplate:item=>h(DataTemplate,{}, {default:()=>h(TextBlock,{Text:'{Binding Label}',class:item.Important?'important-content':'normal-content'})})}
</script>
<template><Page><StackPanel Spacing="10">
 <Button id="change" @Click="content={Label:'Beta',Important:true}">Change</Button>
 <Button id="api" @Click="ex.Content={Label:'Gamma',Important:false}">API</Button>
 <Expander id="selector" ref="ex" Header="Selector" IsExpanded="True" :Content="content" :ContentTemplateSelector="selector"><Expander.ContentTransitions><ContentThemeTransition HorizontalOffset="25"/></Expander.ContentTransitions></Expander>
 <Expander id="template" Header="Template" IsExpanded="True" :Content="content"><Expander.ContentTemplate><DataTemplate><TextBlock Text="{Binding Label}"/></DataTemplate></Expander.ContentTemplate></Expander>
 <Expander id="inline" Header="Inline" IsExpanded="True"><TextBlock Text="Inline content"/></Expander>
 <Expander id="plain" Header="Plain" IsExpanded="True" Content="Plain content"/>
</StackPanel></Page></template>
