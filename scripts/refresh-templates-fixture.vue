<script setup>
import {ref,h} from 'vue'
import {DataTemplate,TextBlock,ScrollViewer,StackPanel} from '../src/index.ts'
const content=ref({Label:'Alpha',Important:false}),rc=ref(null),count=ref(0)
const selector={SelectTemplate:item=>h(DataTemplate,{}, {default:()=>h(ScrollViewer,{Height:145,Width:240,VerticalScrollMode:'Enabled',VerticalScrollBarVisibility:'Auto'},{default:()=>h(StackPanel,{}, {default:()=>[h(TextBlock,{Text:'{Binding Label}',class:item.Important?'important-content':'normal-content'}),h(TextBlock,{Text:'Scrollable',Height:300})]})})})}
</script>
<template><Page><StackPanel Spacing="10">
 <Button id="change" @Click="content={Label:'Beta',Important:true}">Change</Button>
 <Button id="api" @Click="rc.Content={Label:'Gamma',Important:false}">API</Button>
 <Button id="request" @Click="rc.RequestRefresh()">Request</Button>
 <TextBlock id="count" :Text="String(count)"/>
 <RefreshContainer id="selector" ref="rc" Width="280" Height="178" :Content="content" :ContentTemplateSelector="selector" @RefreshRequested="count++"><RefreshContainer.ContentTransitions><ContentThemeTransition HorizontalOffset="25"/></RefreshContainer.ContentTransitions></RefreshContainer>
 <RefreshContainer id="template" Width="280" Height="80" :Content="content"><RefreshContainer.ContentTemplate><DataTemplate><TextBlock Text="{Binding Label}"/></DataTemplate></RefreshContainer.ContentTemplate></RefreshContainer>
 <RefreshContainer id="nested-template" Width="280" Height="80" :Content="content"><RefreshContainer.ContentTemplate><DataTemplate><ScrollViewer Height="70" Width="240"><StackPanel><TextBlock class="nested-label" Text="{Binding Label}"/><TextBlock Text="Scroll body" Height="160"/></StackPanel></ScrollViewer></DataTemplate></RefreshContainer.ContentTemplate></RefreshContainer>
 <RefreshContainer id="inline" Width="280" Height="80"><TextBlock Text="Inline content"/></RefreshContainer>
 <RefreshContainer id="plain" Width="280" Height="80" Content="Plain content"/>
</StackPanel></Page></template>
