<script setup>
import {ref,h,defineComponent} from 'vue'
import {Page,TextBlock,DataTemplate} from '../src/index.ts'
const data=ref({Label:'Alpha',Important:false}),frame=ref(null),page=ref(null),inline=ref(null),bars=ref(null),barClicks=ref(0)
const selector={SelectTemplate:item=>h(DataTemplate,{}, {default:()=>h(TextBlock,{Text:'{Binding Label}',class:item.Important?'important':'normal'})})}
const DemoPage=defineComponent({setup:()=>()=>h(Page,{}, {default:()=>h(TextBlock,{Text:'Navigated page'})})})
</script>
<template><Page><StackPanel Spacing="10">
 <Button id="change" @Click="data={Label:'Beta',Important:true}">Change data</Button>
 <Button id="write" @Click="frame.Content={Label:'Gamma',Important:false};page.Content='New page';inline.Content='Replaced inline'">Write</Button>
 <Button id="nav" @Click="frame.Navigate(DemoPage)">Navigate</Button>
 <Frame id="templated" ref="frame" :Content="data"><Frame.ContentTemplate><DataTemplate><TextBlock Text="{Binding Label}"/></DataTemplate></Frame.ContentTemplate></Frame>
 <Frame id="selector" :Content="data" :ContentTemplateSelector="selector"/>
 <Frame id="inline" ref="inline"><Frame.Content><TextBlock Text="Inline frame"/></Frame.Content></Frame>
 <Page class="direct-page" ref="page" Content="Direct page"/>
 <Page class="declared-page"><Page.Content><TextBlock Text="Declared page"/></Page.Content></Page>
 <Page class="bar-page" ref="bars" Height="240" Width="400">
   <Page.TopAppBar><CommandBar><AppBarButton Label="Top action" Icon="Add" @Click="barClicks++"/></CommandBar></Page.TopAppBar>
   <Page.BottomAppBar><CommandBar><AppBarButton Label="Bottom action" Icon="Accept" @Click="barClicks++"/></CommandBar></Page.BottomAppBar>
   <ScrollViewer><TextBlock Text="Page contents" Height="400"/></ScrollViewer>
 </Page>
 <TextBlock id="bar-count" :Text="String(barClicks)"/><Button id="remove-bottom" @Click="bars.BottomAppBar=null">Remove bottom</Button>
 <Page class="regular-page"><TextBlock Text="Regular page"/></Page>
</StackPanel></Page></template>