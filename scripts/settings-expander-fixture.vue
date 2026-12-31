<template>
<div style="width:600px">
  <SettingsExpander ref="exp" id="main" Header="Heading" Description="Description" v-model:IsExpanded="expanded" @Expanded="opens++" @Collapsed="closes++">
    <SettingsExpander.Content><button id="header-button" @click="buttonClicks++">Header button</button></SettingsExpander.Content>
    <SettingsExpander.HeaderIcon><span id="icon">I</span></SettingsExpander.HeaderIcon>
    <SettingsExpander.ItemsHeader><span id="items-header">Header before items</span></SettingsExpander.ItemsHeader>
    <SettingsExpander.Items><SettingsCard Header="First"><button id="item-button" @click="itemClicks++">Item button</button></SettingsCard><SettingsCard Header="Second" /></SettingsExpander.Items>
    <SettingsExpander.ItemsFooter><span id="items-footer">Footer</span></SettingsExpander.ItemsFooter>
  </SettingsExpander>
  <SettingsExpander id="source" Header="Source" :ItemsSource="items" :IsExpanded="true" :ItemContainerStyleSelector="selector">
    <SettingsExpander.ItemTemplate><DataTemplate><SettingsCard Header="{x:Bind Name}" /></DataTemplate></SettingsExpander.ItemTemplate>
  </SettingsExpander>
  <SettingsExpander id="factory" Header="Factory" :ItemsSource="items" :ItemTemplate="factory" :IsExpanded="true"/>
  <SettingsExpander id="bare" Header="Bare" :IsEnabled="enabled" :IsExpanded="true"><button id="bare-button">Right side</button><SettingsExpander.Items><SettingsCard Header="Nested" /></SettingsExpander.Items></SettingsExpander>
  <SettingsExpander id="outer-nested" Header="Parent" :IsExpanded="true" Padding="0">
    <SettingsExpander.Content><button>Parent action</button></SettingsExpander.Content>
    <SettingsExpander.Items>
      <SettingsExpander id="nested-expander" Header="Child" Height="50" Padding="0" style="--fixture-test: 1">
        <SettingsExpander.Items><SettingsCard Header="Child card" /></SettingsExpander.Items>
      </SettingsExpander>
    </SettingsExpander.Items>
  </SettingsExpander>
  <button id="add" @click="items.push({Name:'New'})">Add</button>
  <button id="enable" @click="enabled=!enabled">Enabled</button>
  <button id="program" @click="exp.IsExpanded=!exp.IsExpanded">Program</button>
  <output id="counts">{{expanded}},{{opens}},{{closes}},{{buttonClicks}},{{itemClicks}}</output>
</div>
</template>
<script setup>
import {ref, h} from 'vue'
import SettingsExpander from '../src/components/SettingsExpander.vue'
import SettingsCard from '../src/components/SettingsCard.vue'
import {DataTemplate} from '../src/components/CollectionProperties'
const expanded=ref(false), opens=ref(0), closes=ref(0),buttonClicks=ref(0),itemClicks=ref(0),enabled=ref(true),exp=ref(null)
const items=ref([{Name:'One'},{Name:'Two'}])
const selector={SelectStyle:item=>item.Name==='One'?{MinHeight:'63'}:{MinHeight:'58'}}
const factory={GetElement: args=>h(SettingsCard,{Header:'Factory '+args.Data.Name})}
</script>
