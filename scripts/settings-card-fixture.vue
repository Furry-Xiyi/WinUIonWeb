<template>
<div id="normal" style="width:600px">
  <SettingsCard id="marker" :IsClickEnabled="true" :Command="command" CommandParameter="item" @click="cardClicks++" ActionIconToolTip="Go" :IsEnabled="enabled">
    <SettingsCard.Header><span id="header">Heading</span></SettingsCard.Header>
    <SettingsCard.Description><span id="desc">Description</span></SettingsCard.Description>
    <SettingsCard.HeaderIcon><span id="icon">I</span></SettingsCard.HeaderIcon>
    <SettingsCard.ActionIcon><span id="action">A</span></SettingsCard.ActionIcon>
    <SettingsCard.Content><button id="inner" @click="innerClicks++">Nested button</button></SettingsCard.Content>
  </SettingsCard>
  <SettingsCard id="named" Header="Named"><template #HeaderIcon>I</template><template #Content><button>Slot</button></template></SettingsCard>
  <SettingsCard id="left" ContentAlignment="Left" Header="Hidden" Content="Shown"/>
  <SettingsCard id="vertical" ContentAlignment="Vertical" Header="Vertical" Content="Below" />
  <SettingsCard id="hidden" Header="No action" IsClickEnabled :IsActionIconVisible="false"/>
  <SettingsCard id="narrow" Width="250" Header="Tiny" HeaderIcon="I" Content="Below" />
  <SettingsCard id="auto" :Header="dynamicHeader"><input id="auto-input" /></SettingsCard>
  <SettingsCard id="explicit" Header="Ignored"><input id="explicit-input" aria-label="Explicit name" /></SettingsCard>
  <SettingsCard id="labeled" Header="Ignored"><label for="label-input">Real label</label><input id="label-input" /></SettingsCard>
  <SettingsCard id="multiple" Header="Ignored"><input /><input /></SettingsCard>
  <SettingsCard id="templated" :Content="{Name:'Example'}"><SettingsCard.ContentTemplate><DataTemplate><span Text="{x:Bind Name}">Template</span></DataTemplate></SettingsCard.ContentTemplate></SettingsCard>
</div>
<button id="change" @click="dynamicHeader='Updated'">Change</button>
<button id="toggle" @click="enabled=!enabled">Toggle</button>
<output id="counts">{{cardClicks}},{{innerClicks}},{{commandClicks}}</output>
</template>
<script setup>
import {ref} from 'vue'
import SettingsCard from '../src/components/SettingsCard.vue'
import {DataTemplate} from '../src/components/CollectionProperties'
const dynamicHeader=ref('Header name')
const cardClicks=ref(0),innerClicks=ref(0),commandClicks=ref(0),enabled=ref(true)
const command={ CanExecute: x=>x==='item', Execute:()=>commandClicks.value++ }
</script>

