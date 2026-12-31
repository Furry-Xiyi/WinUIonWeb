<script setup>
import {ref} from 'vue'
import {StandardUICommand} from '../src/index.ts'
const command=new StandardUICommand('Copy');const custom=new StandardUICommand('Copy',{Label:'Custom text'})
const scopeLanguage=ref('en-US')
</script>
<template>
 <StackPanel Spacing="12">
  <NavigationView id="native" PaneDisplayMode="Top" IsBackButtonVisible="Visible" IsBackEnabled="True" />
  <TextBox id="defaultText" Text="One two" />
<Button id="defaultCommand" :Command="command" />
<a id="defaultLink" href="#example">Link</a>
  <StackPanel :Language="scopeLanguage">
   <NavigationView id="scoped" PaneDisplayMode="Top" IsBackButtonVisible="Visible" IsBackEnabled="True" />
   <TextBox id="scopedText" Text="One two" />
<Button id="scopedCommand" :Command="command" />
<Button id="customCommand" :Command="custom" />
<a id="scopedLink" href="#example">Link</a>
  </StackPanel>
  <Button id="scopeChange" @click="scopeLanguage='zh-CN'">Switch scope</Button>
 </StackPanel>
</template>
