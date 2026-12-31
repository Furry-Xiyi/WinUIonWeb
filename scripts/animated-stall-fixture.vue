<script setup>
import {ref} from 'vue'
const count=ref(0)
</script>
<template>
<StackPanel Spacing="12" Width="300">
<Button id="press" Width="100" Height="75" @Click="count++">
 <AnimatedIcon Width="48" Height="48"><AnimatedIcon.Source><AnimatedSettingsVisualSource /></AnimatedIcon.Source></AnimatedIcon>
</Button>
<TextBlock id="count" :Text="String(count)"/>
</StackPanel>
</template>
