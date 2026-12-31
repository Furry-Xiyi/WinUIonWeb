<script setup>
import {ref} from 'vue'
const source=ref('/test-bitmap.png'),opts=ref('None'),bitmap=ref(null),progress=ref([]),opened=ref(0),failed=ref(0)
const onProgress=(_s,args)=>progress.value.push(args.Progress)
const reload=()=>{progress.value=[];opts.value='IgnoreImageCache'}
const replace=()=>{progress.value=[];source.value='/test-bitmap.png?replace=1'}
const unknown=()=>{progress.value=[];source.value='/test-bitmap.png?unknown=1'}
const remote=()=>{progress.value=[];source.value=new URL(location.href).searchParams.get('remote')}
const abortLoad=()=>{progress.value=[];source.value='/test-bitmap.png?abort=1';setTimeout(()=>{progress.value=[];source.value='/test-bitmap.png?final=1'},75)}
</script>
<template><Page><StackPanel Spacing="10">
 <Button id="reload" @Click="reload">Reload with no cache</Button><Button id="replace" @Click="replace">Replace source</Button><Button id="unknown" @Click="unknown">Unknown length</Button><Button id="remote" @Click="remote">Opaque remote</Button><Button id="abort" @Click="abortLoad">Abort and replace</Button>
 <Image id="bitmap" Width="120" Height="120" @ImageOpened="opened++" @ImageFailed="failed++"><Image.Source><BitmapImage ref="bitmap" :UriSource="source" :CreateOptions="opts" @DownloadProgress="onProgress"/></Image.Source></Image>
 <TextBlock id="progress" :Text="progress.join(',')"/><TextBlock id="opened" :Text="String(opened)"/><TextBlock id="failed" :Text="String(failed)"/>
 <TextBlock id="option" :Text="bitmap?.CreateOptions"/>
 <Image id="plain" Width="80" Height="80" Source="/test-bitmap.png?plain=1"/>
</StackPanel></Page></template>
