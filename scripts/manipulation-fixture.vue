<script setup>
import {ref} from 'vue'
const records=ref([])
const log=(name)=> (_sender,e)=>{records.value.push({name,delta:e.Delta,cumulative:e.Cumulative,inertial:e.IsInertial})}
</script>
<template>
<StackPanel Spacing="15">
<Border id="translate" Width="280" Height="120" Background="LightBlue" ManipulationMode="TranslateX,TranslateInertia" @ManipulationStarting="(sender,e)=>log('start')(sender,e)" @ManipulationStarted="(sender,e)=>log('started')(sender,e)" @ManipulationDelta="(sender,e)=>log('delta')(sender,e)" @ManipulationInertiaStarting="(sender,e)=>log('inertia')(sender,e)" @ManipulationCompleted="(sender,e)=>log('end')(sender,e)"/>
<Border id="pinch" Width="280" Height="140" Background="LightGreen" ManipulationMode="Scale,Rotate" @ManipulationStarting="(sender,e)=>log('start')(sender,e)" @ManipulationDelta="(sender,e)=>log('delta')(sender,e)" @ManipulationCompleted="(sender,e)=>log('end')(sender,e)"/>
<Border id="system" Width="280" Height="120" Background="LightGray" ManipulationMode="System" @ManipulationDelta="(sender,e)=>log('system')(sender,e)"/>
<TextBlock id="records" :Text="JSON.stringify(records)"/>
</StackPanel>
</template>
