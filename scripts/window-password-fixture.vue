<script setup>
import {ref} from 'vue'
const win=ref(null),box=ref(null),legacy=ref(false),sz=ref(''),vis=ref(''),show=ref(true)
const sizeChanged=(sender,args)=>{sz.value=args.Size.Width+'x'+args.Size.Height+'|'+sender.Bounds.Width}
const visibilityChanged=(sender,args)=>{vis.value=String(args.Visible)+'|'+String(sender.Visible)}
</script>
<template><Window v-if="show" ref="win" @SizeChanged="sizeChanged" @VisibilityChanged="visibilityChanged">
 <StackPanel Spacing="10">
  <TextBlock id="size" :Text="sz"/><TextBlock id="visibility" :Text="vis"/>
  <TextBlock id="bounds" :Text="win?win.Bounds.Width+'x'+win.Bounds.Height+'|'+win.Visible:''"/>
  <PasswordBox id="legacy" ref="box" Width="260" :IsPasswordRevealButtonEnabled="legacy"/>
  <PasswordBox id="explicit" Width="260" IsPasswordRevealButtonEnabled="False" PasswordRevealMode="Visible"/>
  <PasswordBox id="default" Width="260"/>
  <TextBlock id="mode" :Text="box?box.PasswordRevealMode+'|'+box.IsPasswordRevealButtonEnabled:''"/>
  <Button id="toggle" @Click="legacy=!legacy">Toggle</Button>
  <Button id="api" @Click="box.IsPasswordRevealButtonEnabled=false">API</Button>
  <Button id="unmount" @Click="show=false">Unmount</Button>
 </StackPanel>
</Window></template>
