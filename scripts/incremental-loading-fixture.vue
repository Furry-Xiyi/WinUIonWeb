<script setup>
import {reactive,ref} from 'vue'
function source(prefix,limit=49){
 const rows=reactive(Array.from({length:24},(_,i)=>prefix+(i+1))),requests=reactive([])
 Object.defineProperty(rows,'HasMoreItems',{get(){return this.length<limit}})
 Object.defineProperty(rows,'LoadMoreItemsAsync',{value:async function(count){requests.push(count);await new Promise(r=>setTimeout(r,120));const n=Math.min(count,limit-this.length),start=this.length;for(let i=0;i<n;i++)this.push(prefix+(start+i+1));return {Count:n}}})
 return {rows,requests}
}
const list=ref(null),grid=ref(null),L=source('L'),G=source('G',100),manual=ref(0)
const stalledItems=reactive(['One']),stalledCalls=ref(0),stalled=ref(null)
const stalledSource={get Count(){return stalledItems.length},GetAt(i){return stalledItems[i]},HasMoreItems:true,async LoadMoreItemsAsync(){stalledCalls.value++;return {Count:0}}}
const load=async()=>{const [a,b]=await Promise.all([grid.value.LoadMoreItemsAsync(),grid.value.LoadMoreItemsAsync()]);manual.value=a.Count+b.Count}
</script>
<template><Page><StackPanel Spacing="8">
 <Button id="manual" @Click="load">Manual</Button>
 <Button id="edge" @Click="grid.IncrementalLoadingTrigger='Edge'">Edge</Button>
 <TextBlock id="list-requests" :Text="L.requests.join(',')"/>
 <TextBlock id="grid-requests" :Text="G.requests.join(',')"/>
 <TextBlock id="manual-result" :Text="String(manual)"/><TextBlock id="stall-count" :Text="String(stalledCalls)"/><Button id="retry" @Click="stalled.LoadMoreItemsAsync()">Retry</Button>
 <ListView id="list" ref="list" Height="170" Width="300" :ItemsSource="L.rows" DataFetchSize="1" IncrementalLoadingThreshold="0" IncrementalLoadingTrigger="Edge"/>
 <GridView id="grid" ref="grid" Height="170" Width="350" :ItemsSource="G.rows" DataFetchSize="2" IncrementalLoadingThreshold="1" IncrementalLoadingTrigger="None"/>
<ListView id="stalled" ref="stalled" Height="120" Width="260" :ItemsSource="stalledSource" IncrementalLoadingTrigger="Edge"/></StackPanel></Page></template>
