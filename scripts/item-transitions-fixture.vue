<script setup>
import {ref,markRaw} from 'vue'
import {ItemCollectionTransitionProvider,LinedFlowLayoutItemCollectionTransitionProvider,ItemCollectionTransitionOperation as O} from '../src/components/itemCollectionTransitions'
const r=ref(['A','B','C']),v=ref(['A','B','C']),repeater=ref(),view=ref(),records={r:[],v:[],custom:[]},provider=markRaw(new LinedFlowLayoutItemCollectionTransitionProvider())
const record=target=>(sender,e)=>records[target].push({operation:e.Transition.Operation,triggers:e.Transition.Triggers,old:e.Transition.OldBounds,next:e.Transition.NewBounds,started:e.Transition.HasStarted,connected:e.Element.isConnected})
const repeaterDone=record('r')
provider.addEventListener('TransitionCompleted',record('v'))
class CustomProvider extends ItemCollectionTransitionProvider {
 ShouldAnimateCore(t){return t.Operation===O.Add}
 StartTransitions(transitions){for(const t of transitions){const p=t.Start();const animation=p.Element.animate([{opacity:0},{opacity:1}],{duration:140});animation.finished.then(()=>p.Complete())}}
}
const custom=markRaw(new CustomProvider()); custom.addEventListener('TransitionCompleted',record('custom'))
const layout=ref('Vertical'), resourceItems=ref(['X','Y']), resourceRepeater=ref(), resourceEvents=[];const resourceDone=(_s,e)=>resourceEvents.push(e.Transition.Operation)
const modify=(target,op)=>{const list=target==='r'?r:v;if(op==='add')list.value=[list.value[0],'D',...list.value.slice(1)];if(op==='remove')list.value=list.value.filter(x=>x!=='D');if(op==='move')list.value=[list.value.at(-1),...list.value.slice(0,-1)]}
window.transitionFixture={r,v,repeater,view,provider,custom,records,layout,modify,resourceItems,resourceRepeater,resourceEvents}
</script>
<template>
<Page>
 <Page.Resources><LinedFlowLayoutItemCollectionTransitionProvider x:Key="ResourceProvider" TransitionCompleted="resourceDone"/></Page.Resources>
 <StackPanel Orientation="Horizontal" Spacing="20">
  <ScrollViewer Height="300" Width="260" VerticalScrollMode="Enabled" VerticalScrollBarVisibility="Auto">
   <ItemsRepeater ref="repeater" :ItemsSource="r" class="transition-repeater" Width="200">
    <ItemsRepeater.Layout><StackLayout Spacing="6" Orientation="Vertical"/></ItemsRepeater.Layout>
    <ItemsRepeater.ItemTemplate><DataTemplate><Border Height="42" Width="160" Background="LightBlue"><TextBlock Text="{Binding}"/></Border></DataTemplate></ItemsRepeater.ItemTemplate>
    <ItemsRepeater.ItemTransitionProvider><LinedFlowLayoutItemCollectionTransitionProvider TransitionCompleted="repeaterDone"/></ItemsRepeater.ItemTransitionProvider>
   </ItemsRepeater>
  </ScrollViewer>
  <ItemsView ref="view" Height="300" Width="260" class="transition-view" :ItemsSource="v" :ItemTransitionProvider="provider">
   <ItemsView.Layout><StackLayout Spacing="6" Orientation="{x:Bind layout, Mode=OneWay}"/></ItemsView.Layout>
   <ItemsView.ItemTemplate><DataTemplate><ItemContainer Height="42" Width="160"><TextBlock Text="{Binding}"/></ItemContainer></DataTemplate></ItemsView.ItemTemplate>
  </ItemsView>
  <ItemsRepeater ref="resourceRepeater" Width="180" :ItemsSource="resourceItems" ItemTransitionProvider="{StaticResource ResourceProvider}"><ItemsRepeater.Layout><StackLayout Spacing="4"/></ItemsRepeater.Layout><ItemsRepeater.ItemTemplate><DataTemplate><Border Height="32" Width="150" Background="LightBlue"><TextBlock Text="{Binding}"/></Border></DataTemplate></ItemsRepeater.ItemTemplate></ItemsRepeater>
 </StackPanel>
</Page>
</template>