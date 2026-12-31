<script setup>
import {ref,shallowReactive,provide} from 'vue'
import {xamlNameScopeKey} from '../src/index'
const names=shallowReactive({});provide(xamlNameScopeKey,names)
const header=ref('Card bound'),expHeader=ref('Expander bound')
window.toolkitProperty={names,header,expHeader}
</script>
<template><Page><StackPanel Width="500" Spacing="6">
<SettingsCard x:Name="card" id="card" :Header="header" IsClickEnabled="True" Description="Old description" Content="Old content" />
<SettingsCard x:Name="nested" id="nested"><SettingsCard.Header><TextBlock Text="Old nested"/></SettingsCard.Header></SettingsCard>
<SettingsExpander x:Name="ex" id="ex" :Header="expHeader" Description="Old expander description" IsExpanded="True"><SettingsExpander.Content><TextBlock Text="Old expander content"/></SettingsExpander.Content><SettingsExpander.Items><SettingsCard Header="Item"/></SettingsExpander.Items></SettingsExpander>
<WrapPanel x:Name="wrap" id="wrap" Width="300" StretchChild="Last"><Border id="fixed" Width="50" Height="22"/><Border id="stretch" Height="22"><TextBlock Text="X"/></Border></WrapPanel>
</StackPanel></Page></template>
