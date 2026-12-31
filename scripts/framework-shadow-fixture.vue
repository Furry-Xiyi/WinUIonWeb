<script setup>
import {ref} from 'vue'
import {createThemeShadow} from '../src/components/themeShadowRuntime'
const enabled=ref(true),depth=ref(32)
const direct=createThemeShadow()
</script>
<template>
 <StackPanel Spacing="20">
  <Button id="change" @click="depth=64">Depth</Button>
  <Button id="remove" @click="enabled=false">Remove</Button>
  <Button id="caster" :Translation="'0,0,'+depth">Caster<Button.Shadow v-if="enabled"><ThemeShadow /></Button.Shadow></Button>
  <CheckBox id="direct" Content="Direct" Translation="0,0,16" :Shadow="enabled?direct:null" />
 </StackPanel>
</template>
