<script setup>
import {ref,computed} from 'vue'
const sv=ref(),expanded=ref(false),candidate=ref(true)
const anchor= computed(()=>sv.value?.CurrentAnchor?.id??'none')
</script>
<template>
 <StackPanel Spacing="8">
  <Button id="scroll" @click="sv.ScrollTo(0,220,{AnimationMode:'Disabled'})">Scroll</Button>
  <Button id="expand" @click="expanded=true">Expand above</Button>
  <Button id="disable" @click="candidate=false">Disable anchor</Button>
  <TextBlock id="anchorName" :Text="anchor" />
  <ScrollView ref="sv" id="sv" Height="240" Width="250" ContentOrientation="Vertical" VerticalAnchorRatio="0">
   <StackPanel>
    <Border :Height="expanded ? 320 : 220" Background="Gray" />
    <Border id="anchor" Height="60" Background="Green" :CanBeScrollAnchor="candidate"/>
    <Border Height="600" Background="Red"/>
   </StackPanel>
  </ScrollView>
 </StackPanel>
</template>
