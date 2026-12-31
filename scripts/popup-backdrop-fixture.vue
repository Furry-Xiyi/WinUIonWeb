<script setup>
import {ref} from 'vue'
import {MicaBackdrop as MicaValue} from '../src/components/systemBackdrop'
const open=ref(false),pop=ref(null),content=ref('First'),count=ref(0)
const replace=()=>{pop.value.SystemBackdrop=new MicaValue()}
</script>
<template>
 <Page><StackPanel Spacing="10">
  <Button id="open" @Click="open=true">Open</Button>
  <TextBlock id="count" :Text="String(count)"/>
  <Popup ref="pop" :IsOpen="open" RequestedTheme="Dark" HorizontalOffset="10" VerticalOffset="20" IsLightDismissEnabled="False">
   <Popup.SystemBackdrop><DesktopAcrylicBackdrop/></Popup.SystemBackdrop>
   <Popup.ChildTransitions><TransitionCollection><PopupThemeTransition FromVerticalOffset="25"/><ContentThemeTransition HorizontalOffset="35"/></TransitionCollection></Popup.ChildTransitions>
   <Popup.Child>
    <StackPanel class="popup-test-child" Width="230" Height="160" Spacing="8">
     <TextBlock class="popup-value" :Text="content"/>
     <Button class="popup-change" @Click="content='Changed';count++">Change</Button>
     <Button class="popup-replace" @Click="replace">Replace backdrop</Button>
     <Button class="popup-clear" @Click="pop.SystemBackdrop=null">Clear backdrop</Button>
    </StackPanel>
   </Popup.Child>
  </Popup>
 </StackPanel></Page>
</template>
