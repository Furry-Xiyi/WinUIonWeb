<script setup>
import {ref} from 'vue'
const uri=ref('ms-appx:///default-style-dictionary.xaml')
</script>
<template>
<Page><StackPanel Spacing="8">
  <Button id="uri" :DefaultStyleResourceUri="uri"/>
  <Button id="override" :DefaultStyleResourceUri="uri" Width="125" Content="Local"/>
  <Button id="clear" @Click="uri=''">Clear</Button>
</StackPanel></Page>
</template>
