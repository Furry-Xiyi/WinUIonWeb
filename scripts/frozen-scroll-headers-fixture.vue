<script setup>
import {ref,h} from 'vue'
import {TextBlock} from '../src/index.ts'
const scroll=ref(null)
</script>
<template><Page><StackPanel Spacing="10">
<Button id="move" @Click="scroll.ChangeView(100,120,null,true)">Move</Button>
<Button id="replace" @Click="scroll.TopLeftHeader=h(TextBlock,{Text:'New corner',Width:60,Height:30})">Replace</Button>
<ScrollViewer id="scroll" ref="scroll" Width="360" Height="260" HorizontalScrollMode="Enabled" HorizontalScrollBarVisibility="Visible" VerticalScrollBarVisibility="Visible">
 <ScrollViewer.TopLeftHeader><Border Width="60" Height="30" Background="#aabbcc"><TextBlock Text="Corner"/></Border></ScrollViewer.TopLeftHeader>
 <ScrollViewer.TopHeader><StackPanel Orientation="Horizontal"><Border v-for="i in 8" :key="i" Width="100" Height="30" Background="#ddeeff"><TextBlock :Text="'Column '+i"/></Border></StackPanel></ScrollViewer.TopHeader>
 <ScrollViewer.LeftHeader><StackPanel><Border v-for="i in 8" :key="i" Width="60" Height="60" Background="#ccddee"><TextBlock :Text="'Row '+i"/></Border></StackPanel></ScrollViewer.LeftHeader>
 <Border Width="800" Height="480" Background="#eeeeee" HorizontalAlignment="Left" VerticalAlignment="Top"><TextBlock Text="Data content"/></Border>
</ScrollViewer>
<ScrollViewer id="plain" Width="360" Height="260"><Border Height="480"><TextBlock Text="Plain"/></Border></ScrollViewer>
</StackPanel></Page></template>
