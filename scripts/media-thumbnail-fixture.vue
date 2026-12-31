<script setup>
import { ref } from 'vue'
const source=ref(''), requests=[]
const thumbnail=(_sender,args)=>{
 const d=args.GetDeferral(), entry={time:args.PositionSeconds,complete:()=>{const svg='<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="blue"/><text x="5" y="30" fill="white">'+args.PositionSeconds+'</text></svg>';args.SetThumbnailImage(new Blob([svg],{type:'image/svg+xml'}));d.Complete()}}
 requests.push(entry)
}
window.mediaFixture={source,requests}
</script>
<template><Page><MediaPlayerElement Width="600" Height="340" AreTransportControlsEnabled="True" :Source="source"><MediaPlayerElement.TransportControls><MediaTransportControls ThumbnailRequested="thumbnail" ShowAndHideAutomatically="False" /></MediaPlayerElement.TransportControls></MediaPlayerElement></Page></template>