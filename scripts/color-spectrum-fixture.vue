<script setup>
import {ref} from 'vue'
const mode=ref(2),ring=ref(false),show=ref(true),slide=ref(true),horizontal=ref(false),maxHue=ref(260)
const color=ref('#19A07D')
</script>
<template><Page>
 <div style="display:flex;gap:8px">
  <button id="mode" @click="mode=(mode+1)%6">Mode {{mode}}</button>
  <button id="ring" @click="ring=!ring">Ring</button>
  <button id="visibility" @click="show=!show">Show</button>
  <button id="slider" @click="slide=!slide">Slider</button>
  <button id="orientation" @click="horizontal=!horizontal">Orientation</button>
  <button id="bounds" @click="maxHue=100">Range</button>
 </div>
 <ColorPicker v-model:Color="color" :ColorSpectrumComponents="mode" :ColorSpectrumShape="ring?'Ring':'Box'" :Orientation="horizontal?'Horizontal':'Vertical'" :IsColorSpectrumVisible="show" :IsColorSliderVisible="slide" IsColorPreviewVisible="True" IsAlphaEnabled="True" IsAlphaSliderVisible="True" :PreviousColor="{R:255,G:51,B:102,A:255}" MinHue="30" :MaxHue="maxHue" MinSaturation="20" MaxSaturation="90" MinValue="30" MaxValue="90"/>
 <div id="color">{{color}}</div>
</Page></template>
