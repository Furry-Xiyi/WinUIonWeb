<script setup>
import {ref} from 'vue'
import {MicaBackdrop as MicaValue} from '../src/components/systemBackdrop'
const cbf=ref(null),anchor=ref(null),allowed=ref(null),count=ref(0),ordinary=ref(0),invoked=ref(0)
const backdrop=()=>{cbf.value.SystemBackdrop=new MicaValue()}
</script>
<template><Page RequestedTheme="Dark"><StackPanel Spacing="18" Margin="40" HorizontalAlignment="Left">
 <Button ref="anchor" id="open" @Click="cbf.ShowAt(anchor)">Open</Button>
 <Button id="switch" @Click="backdrop">Replace</Button>
 <Button ref="allowed" id="allow" @Click="count++">Allowed</Button>
 <Button id="other" @Click="ordinary++">Other</Button>
 <TextBlock id="count" :Text="String(count)"/><TextBlock id="ordinary" :Text="String(ordinary)"/><TextBlock id="invoked" :Text="String(invoked)"/>
 <CommandBarFlyout ref="cbf" Placement="Right" :OverlayInputPassThroughElement="allowed" LightDismissOverlayMode="On" AllowFocusOnInteraction="False">
  <CommandBarFlyout.SystemBackdrop><DesktopAcrylicBackdrop/></CommandBarFlyout.SystemBackdrop>
  <CommandBarFlyout.PrimaryCommands><AppBarButton Label="Primary" Icon="Accept" @Click="invoked++"/></CommandBarFlyout.PrimaryCommands>
  <CommandBarFlyout.SecondaryCommands><AppBarButton Label="Secondary" @Click="invoked++"/></CommandBarFlyout.SecondaryCommands>
 </CommandBarFlyout>
 <Button id="clear" @Click="cbf.SystemBackdrop=null">Clear</Button>
</StackPanel></Page></template>
