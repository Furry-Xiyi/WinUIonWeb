<script setup>
import {ref} from 'vue'
import {WebCollectionContainer} from '../src/components/webCollectionContainers'
const l=ref(['A','B']),g=ref(['A','B']),groups=[{Title:'First',Items:['C','D']}],events={l:[],g:[],lh:[],gh:[],custom:[]},chosen={l:null,g:null}
const choose=(target)=>(_sender,args)=>{
 if(args.Item==='A'){const c=new WebCollectionContainer();c.AutomationName='Chosen '+target;c.Content='Prepared '+target;args.ItemContainer=c;args.IsContainerPrepared=true;chosen[target]=c}
 events[target].push(['choose',args.Item,args.ItemIndex,args.ItemContainer.Element===null])
}
const changing=target=>(_sender,args)=>{
 events[target].push(['phase',args.Item,args.Phase,args.ItemContainer.Element instanceof HTMLElement,args.ItemContainer===chosen[target],args.InRecycleQueue])
 if(args.Phase===0&&args.Item==='A'){
  args.RegisterUpdateCallback(2,(_s,next)=>{next.ItemContainer.Background='#ff0000';events[target].push(['callback',next.Item,next.Phase]);next.RegisterUpdateCallback((_s,last)=>events[target].push(['next',last.Item,last.Phase]))})
 }
 if(args.Phase===0&&args.Item==='Gone'){
  args.RegisterUpdateCallback(4,()=>events[target].push(['stale']))
  queueMicrotask(()=>{const source=target==='l'?l:g;source.value=source.value.filter(x=>x!=='Gone')})
 }
}
const lc=choose('l'),gc=choose('g'),lp=changing('l'),gp=changing('g')
const header=target=>(_sender,args)=>{const c=new WebCollectionContainer();c.AutomationName='Accessible '+target;c.Content='Header '+target;args.GroupHeaderContainer=c;events[target].push([args.GroupIndex,args.Group.Title])}
const lh=header('lh'),gh=header('gh')
const custom=()=>events.custom.push('unexpected')
window.containerFixture={l,g,events,chosen}
</script>
<template><Page><StackPanel Spacing="10">
 <StackPanel Orientation="Horizontal" Spacing="12">
  <ListView class="container-list" Width="220" :ItemsSource="l" ChoosingItemContainer="lc" ContainerContentChanging="lp"/>
  <GridView class="container-grid" Width="220" :ItemsSource="g" ChoosingItemContainer="gc" ContainerContentChanging="gp"><GridView.ItemsPanel><ItemsPanelTemplate><ItemsWrapGrid ItemWidth="90" ItemHeight="70"/></ItemsPanelTemplate></GridView.ItemsPanel></GridView>
 </StackPanel>
 <StackPanel Orientation="Horizontal" Spacing="12">
  <ListView class="container-list-group" Width="220" IsGrouped="True" :ItemsSource="groups" ChoosingGroupHeaderContainer="lh"/>
  <GridView class="container-grid-group" Width="220" IsGrouped="True" :ItemsSource="groups" ChoosingGroupHeaderContainer="gh"/>
  <ListView Width="180" :ItemsSource="['custom']" ChoosingItemContainer="custom" ContainerContentChanging="custom"><ListView.ItemsPanel><ItemsPanelTemplate><StackPanel/></ItemsPanelTemplate></ListView.ItemsPanel></ListView>
 </StackPanel>
</StackPanel></Page></template>