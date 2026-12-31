<script setup lang="ts">
import {ref} from 'vue'
const language=ref('en-US');const clicked=ref(0);const bad=ref(0);const rows=ref([1,2,3]);const menu=ref();
Object.assign(window,{switchLocale:()=>{language.value=language.value==='en-US'?'zh-CN':'en-US'},showMenu:()=>menu.value?.ShowAt(document.querySelector('#menu-anchor')),clicks:()=>[clicked.value,bad.value]})
</script>
<template>
<Page :Language="language">
  <StackPanel>
    <TextBlock id="greeting" x:Uid="Greeting" Text="Default greeting" Width="80" />
    <Button id="submit" x:Uid="Submit" Content="Default button" />
    <TextBlock id="chinese-only" x:Uid="ChineseOnly" Text="Markup only" />
    <TextBlock id="missing" x:Uid="Missing" Text="Default missing" />
    <TextBlock id="bare" x:Uid="Bare" Text="Default bare" />
    <TextBlock id="fallback" x:Uid="Fallback" />
    <TextBlock id="empty" x:Uid="Empty" Text="Default empty" />
    <TextBlock id="literal" x:Uid="Literal" />
    <Button id="danger" x:Uid="Danger" Content="Default button" @Click="clicked++" />
    <StackPanel Language="zh-CN"><TextBlock id="scope" x:Uid="Greeting" /></StackPanel>
    <StackPanel Language="fr-FR"><TextBlock id="scope-fr" x:Uid="Greeting" /></StackPanel>
    <ComboBox Width="180" x:Uid="Choice" :ItemsSource="rows" />
    <ComboBox Width="180" x:Uid="EditableChoice" IsEditable="True" :ItemsSource="rows" />
    <Button id="menu-anchor" Content="Open menu"><Button.Flyout><MenuFlyout><MenuFlyoutItem x:Uid="Menu" /></MenuFlyout></Button.Flyout></Button>
    <ListView :ItemsSource="rows"><ListView.ItemTemplate><DataTemplate><TextBlock x:Uid="Item" /></DataTemplate></ListView.ItemTemplate></ListView>
  </StackPanel>
</Page>
</template>
