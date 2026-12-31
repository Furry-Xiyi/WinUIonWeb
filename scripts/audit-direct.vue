<template><Page><StackPanel Width="570">
<Expander id="plain" x:Name="plain" Header="old" Content="contentOld" Expanding="opened" Collapsed="closed"/>
<Expander id="group" x:Name="group" Header="oldGroup" Content="oldTop" IsExpanded="True" Expanding="opened" Collapsed="closed"><Expander.Items><Card Header="Child"/></Expander.Items></Expander>
<SettingsExpander id="tk" x:Name="tk" Header="oldTk" Content="tkTop" IsExpanded="True" Expanded="opened" Collapsed="closed"><SettingsExpander.Items><SettingsCard Header="ChildTk"/></SettingsExpander.Items></SettingsExpander>
<Expander id="tpl" x:Name="tpl" Header="original"><Expander.HeaderTemplate><DataTemplate><TextBlock Text="Formatted Header"/></DataTemplate></Expander.HeaderTemplate></Expander>
<Card id="card" x:Name="card" Header="Alias" IsClickEnabled="True" Click="cardClicked" />
</StackPanel></Page></template>
<script setup>
import {ref,shallowReactive,provide} from 'vue'
import {xamlNameScopeKey} from '../src/index'
const names=shallowReactive({});provide(xamlNameScopeKey,names)
const events=[]
const event=k=>(s,a)=>events.push([k,s?.Header,s===names.plain,s===names.group,s===names.tk,s===names.card])
const opened=event('open'),closed=event('close'),cardClicked=event('click')
window.audit={names,events}
</script>
