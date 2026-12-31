<script setup>
import {ref} from 'vue'
import {MicaBackdrop as MicaValue} from '../src/components/systemBackdrop'
const flyout=ref(null),count=ref(0)
</script>
<template>
 <Page RequestedTheme="Dark"><StackPanel Spacing="10">
  <Button id="open">Open
   <Button.Flyout><Flyout ref="flyout" Placement="Bottom">
    <Flyout.SystemBackdrop><DesktopAcrylicBackdrop/></Flyout.SystemBackdrop>
    <StackPanel Width="230" Spacing="8">
     <TextBlock id="count" :Text="String(count)"/>
     <Button id="change" @Click="count++">Change</Button>
     <Button id="replace" @Click="flyout.SystemBackdrop=new MicaValue()">Replace</Button>
     <Button id="clear" @Click="flyout.SystemBackdrop=null">Clear</Button>
    </StackPanel>
   </Flyout></Button.Flyout>
  </Button>
 </StackPanel></Page>
</template>
