<script setup>
import {ref} from 'vue'
const active=ref(true),menu=ref(),count=ref(0)
</script>
<template>
 <StackPanel Spacing="10">
  <Button id="remove" @click="active=false">Remove</Button>
  <TextBlock id="count" :Text="String(count)"/>
  <Border id="structural" Width="240" Height="70" Background="Red" TabIndex="0">
   <Border.ContextFlyout v-if="active"><MenuFlyout><MenuFlyoutItem Text="Structural item" @Click="count++" /></MenuFlyout></Border.ContextFlyout>
   <TextBlock Text="Content remains" />
  </Border>
  <Border id="object" Width="240" Height="70" Background="Blue" :ContextFlyout="menu">
   <TextBlock Text="Object" />
  </Border>
  <MenuFlyout ref="menu"><MenuFlyoutItem Text="Object item" @Click="count++" /></MenuFlyout>
 </StackPanel>
</template>
