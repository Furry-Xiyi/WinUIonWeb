<script setup>
import { ref } from 'vue'
const mode=new URLSearchParams(location.search).get('mode') || 'nav'
const nav=ref(null),tabs=ref(null)
const navItems=Array.from({length:500},(_,i)=>({Content:'Item '+i,Tag:'item-'+i}))
const tabItems=Array.from({length:500},(_,i)=>({Header:'Tab '+i,Content:'Content '+i}))
window.navTabFixture={nav,tabs,navItems,tabItems}
</script>
<template><Page>
  <NavigationView v-if="mode==='nav'" ref="nav" Width="800" Height="550" PaneDisplayMode="Left" IsPaneOpen="True" :MenuItemsSource="navItems" :IsSettingsVisible="false" :SelectedItem="navItems[0]" />
  <TabView v-else ref="tabs" Width="800" Height="550" :TabItemsSource="tabItems" :CanReorderTabs="false" :AllowDropTabs="false" :CanDragTabs="false" />
</Page></template>
