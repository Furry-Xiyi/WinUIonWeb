<script setup>
import {ref} from 'vue'
const allowed=ref(null),other=ref(null),flyout=ref(null),count=ref(0),otherCount=ref(0)
const clicked=()=>count.value++
</script>
<template><Page><StackPanel Spacing="20" HorizontalAlignment="Left" Margin="40">
  <Button id="open">Open
   <Button.Flyout><Flyout ref="flyout" Placement="Right" LightDismissOverlayMode="On" :OverlayInputPassThroughElement="allowed">
     <StackPanel Width="180" Spacing="8"><TextBlock Text="Flyout"/><Button id="change" @Click="flyout.OverlayInputPassThroughElement=other">Change target</Button></StackPanel>
   </Flyout></Button.Flyout>
  </Button>
  <Button ref="allowed" id="allow" Width="110" @Click="clicked">Allowed</Button>
  <Button ref="other" id="other" Width="110" @Click="otherCount++">Other</Button>
  <TextBlock id="count" :Text="String(count)"/><TextBlock id="other-count" :Text="String(otherCount)"/>
</StackPanel></Page></template>
