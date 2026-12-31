<script setup>
import {ref} from 'vue'
const changed=ref(false),transitionOn=ref(true)
</script>
<template>
 <StackPanel Spacing="20">
  <Button id="change" @click="changed=!changed">Change</Button>
  <Button id="remove" @click="transitionOn=false">Remove</Button>
  <Border id="opacity" Width="120" Height="30" Background="Red" :Opacity="changed ? 0.2 : 1">
   <Border.OpacityTransition v-if="transitionOn"><ScalarTransition Duration="0:0:0.5" /></Border.OpacityTransition>
  </Border>
  <Border id="rotation" Width="120" Height="30" Background="Red" :Rotation="changed ? 90 : 0" :RotationTransition="{Duration:'0:0:0.5'}" />
  <Border id="translation" Width="120" Height="30" Background="Red" :Translation="changed ? '80,60,0':'0,0,0'">
   <Border.TranslationTransition><Vector3Transition Duration="0:0:0.5" Components="X" /></Border.TranslationTransition>
  </Border>
  <Border id="scale" Width="120" Height="30" Background="Red" :Scale="changed ? '2,1.5,1':'1,1,1'">
   <Border.ScaleTransition><Vector3Transition Duration="0:0:0.5" /></Border.ScaleTransition>
  </Border>
 </StackPanel>
</template>
