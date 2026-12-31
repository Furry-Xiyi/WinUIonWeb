<script setup>
import {ref} from 'vue'
const rounding=ref(true)
</script>
<template>
<Page><StackPanel Spacing="8">
 <Button id="toggle" @Click="rounding=!rounding">Toggle</Button>
 <StackPanel :UseLayoutRounding="rounding">
  <Button id="a" Width="100.3" Height="40.3" Margin="10.3,0,0,0" HorizontalAlignment="Left">Round</Button>
  <Button id="b" Width="100.3" Height="40.3" Margin="10.3,0,0,0" UseLayoutRounding="False" HorizontalAlignment="Left">Subpixel</Button>
 </StackPanel>
</StackPanel></Page>
</template>
