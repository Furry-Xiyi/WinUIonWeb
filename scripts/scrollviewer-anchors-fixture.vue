<script setup>
import {ref} from 'vue'
const viewer=ref(null),a=ref(null),b=ref(null),bottom=ref(null),focusViewer=ref(null),far=ref(null),near=ref(null)
const before=ref(170),endHeight=ref(500),focusEnabled=ref(false),override=ref(false),requested=ref(0),candidateCount=ref(0)
const onAnchor=(_sender,args)=>{requested.value++;candidateCount.value=args.AnchorCandidates.length;if(override.value)args.Anchor=b.value}
window.anchorFixture={viewer,a,b,bottom,focusViewer,far,near,before,endHeight,focusEnabled,override,requested,candidateCount}
</script>
<template><Page><StackPanel Spacing="10" HorizontalAlignment="Left">
 <ScrollViewer ref="viewer" id="viewer" Width="300" Height="180" VerticalAnchorRatio="0.5" @AnchorRequested="onAnchor">
  <StackPanel><Border :Height="before"/><Border ref="a" id="anchor-a" Height="55" Background="Red" CanBeScrollAnchor="True"/><Border ref="b" id="anchor-b" Height="55" Background="Blue" CanBeScrollAnchor="True"/><Border Height="500"/></StackPanel>
 </ScrollViewer>
 <ScrollViewer ref="bottom" id="bottom" Width="300" Height="110" VerticalAnchorRatio="1"><Border :Height="endHeight" Background="Gray"/></ScrollViewer>
 <ScrollViewer ref="focusViewer" id="focus-viewer" Width="300" Height="140" :BringIntoViewOnFocusChange="focusEnabled">
  <StackPanel><Button ref="near" id="focus-near">Near</Button><Border Height="600"/><Button ref="far" id="focus-far">Far</Button></StackPanel>
 </ScrollViewer>
 <ListView id="focus-list" Width="300" Height="120" SelectionMode="Single" ScrollViewer.BringIntoViewOnFocusChange="False" :ItemsSource="Array.from({length:25},(_,i)=>'Row '+i)"/>
</StackPanel></Page></template>
