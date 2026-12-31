<script setup>
import {ref} from 'vue'
const trace=ref([])
function add(who,name,stop=false){return (sender,args)=>{trace.value.push(who+':'+name+(args.HoldingState?':'+args.HoldingState:''));if(stop)args.Handled=true}}
const tapParent=add('parent','tap'),doubleParent=add('parent','double'),rightParent=add('parent','right'),holdParent=add('parent','hold')
const tapChild=add('child','tap'),doubleChild=add('child','double'),rightChild=add('child','right'),holdChild=add('child','hold'),handled=add('handled','tap',true)
</script>
<template>
 <StackPanel Spacing="8" id="parent" @Tapped="tapParent" @DoubleTapped="doubleParent" @RightTapped="rightParent" @Holding="holdParent">
  <Border id="child" Width="160" Height="60" Background="Red" @Tapped="tapChild" @DoubleTapped="doubleChild" @RightTapped="rightChild" @Holding="holdChild" />
  <Border id="blocked" Width="160" Height="60" Background="Blue" IsTapEnabled="False" IsDoubleTapEnabled="False" IsRightTapEnabled="False" IsHoldingEnabled="False" @Tapped="tapChild" @DoubleTapped="doubleChild" @RightTapped="rightChild" @Holding="holdChild" />
  <Border id="handled" Width="160" Height="60" Background="Green" @Tapped="handled" />
  <TextBlock id="result" :Text="trace.join('|')" />
 </StackPanel>
</template>
