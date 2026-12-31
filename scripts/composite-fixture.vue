<script setup>
import {ref} from 'vue'
const mode=ref('MinBlend')
</script>
<template>
<StackPanel Spacing="8">
  <Grid Width="100" Height="100" Background="#20C080" HorizontalAlignment="Left" style="isolation:isolate">
    <Border id="overlay" Width="80" Height="80" Background="#C040F0" :CompositeMode="mode"/>
  </Grid>
  <Button id="normal" @Click="mode='SourceOver'">Normal</Button>
  <Button id="inherit" @Click="mode='Inherit'">Inherit</Button>
 </StackPanel>
</template>
