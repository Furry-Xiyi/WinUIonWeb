<script setup>
import {ref,h} from 'vue'
import {DataTemplate,TextBlock} from '../src/index.ts'
const count=ref(0),last=ref(''),checked=ref(false),content=ref({Label:'Alpha',Important:false})
const command={CanExecute:()=>true,Execute:p=>{count.value++;last.value=p}}
const selector={SelectTemplate:item=>h(DataTemplate,{}, {default:()=>h(TextBlock,{Text:'{Binding Label}',class:item.Important?'important-content':'normal-content'})})}
</script>
<template><Page><StackPanel Spacing="14">
 <Button id="change" @Click="content={Label:'Beta',Important:true}">Change</Button>
 <AppBarButton id="release" Label="Release" Icon="Accept" :Command="command" CommandParameter="Release"/>
 <AppBarButton id="press" Label="Press" Icon="Accept" ClickMode="Press" :Command="command" CommandParameter="Press"/>
 <AppBarButton id="hover" Label="Hover" Icon="Accept" ClickMode="Hover" :Command="command" CommandParameter="Hover"/>
 <AppBarToggleButton id="toggle" Label="Toggle" Icon="Accept" ClickMode="Press" :Command="command" CommandParameter="Toggle" v-model:IsChecked="checked"/>
 <AppBarButton id="template" Label="Template" :Content="content" :ContentTemplateSelector="selector"><AppBarButton.ContentTransitions><ContentThemeTransition HorizontalOffset="20"/></AppBarButton.ContentTransitions></AppBarButton>
 <AppBarToggleButton id="toggle-template" Label="Template" :Content="content"><AppBarToggleButton.ContentTemplate><DataTemplate><TextBlock Text="{Binding Label}"/></DataTemplate></AppBarToggleButton.ContentTemplate></AppBarToggleButton>
 <TextBlock id="status" :Text="count+'|'+last+'|'+checked"/>
</StackPanel></Page></template>
