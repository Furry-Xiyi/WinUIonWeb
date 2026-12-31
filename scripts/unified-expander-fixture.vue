<template>
<div style="width:600px">
  <Expander ref="exp" id="main" Header="Heading" Description="Description" v-model:IsExpanded="expanded" @Expanded="opens++" @Collapsed="closes++">
    <Expander.HeaderControls><button id="header-button" @click="buttonClicks++">Header button</button></Expander.HeaderControls>
    <Expander.HeaderIcon><span id="icon">I</span></Expander.HeaderIcon>
    <Expander.ItemsHeader><span id="items-header">Header before items</span></Expander.ItemsHeader>
    <Expander.Items><Card Header="First"><button id="item-button" @click="itemClicks++">Item button</button></Card><Card Header="Second" /></Expander.Items>
    <Expander.ItemsFooter><span id="items-footer">Footer</span></Expander.ItemsFooter>
  </Expander>
  <Expander id="source" Header="Source" :ItemsSource="items" :IsExpanded="true" :ItemContainerStyleSelector="selector">
    <Expander.ItemTemplate><DataTemplate><Card Header="{x:Bind Name}" /></DataTemplate></Expander.ItemTemplate>
  </Expander>
  <Expander id="factory" Header="Factory" :ItemsSource="items" :ItemTemplate="factory" :IsExpanded="true"/>
  <Expander id="bare" Header="Bare" :IsEnabled="enabled" :IsExpanded="true"><Expander.HeaderControls><button id="bare-button">Right side</button></Expander.HeaderControls><Expander.Items><Card Header="Nested" /></Expander.Items></Expander>
  <Expander id="outer-nested" Header="Parent" :IsExpanded="true" Padding="0">
    <Expander.HeaderControls><button>Parent action</button></Expander.HeaderControls>
    <Expander.Items>
      <Expander id="nested-expander" Header="Child" Height="50" Padding="0" style="--fixture-test: 1">
        <Expander.Items><Card Header="Child card" /></Expander.Items>
      </Expander>
    </Expander.Items>
  </Expander>
  <button id="add" @click="items.push({Name:'New'})">Add</button>
  <button id="enable" @click="enabled=!enabled">Enabled</button>
  <button id="program" @click="exp.IsExpanded=!exp.IsExpanded">Program</button>
  <output id="counts">{{expanded}},{{opens}},{{closes}},{{buttonClicks}},{{itemClicks}}</output>
</div>
</template>
<script setup>
import {ref, h} from 'vue'
import { Expander, Card } from '../src/index.ts'
import {DataTemplate} from '../src/components/CollectionProperties'
const expanded=ref(false), opens=ref(0), closes=ref(0),buttonClicks=ref(0),itemClicks=ref(0),enabled=ref(true),exp=ref(null)
const items=ref([{Name:'One'},{Name:'Two'}])
const selector={SelectStyle:item=>item.Name==='One'?{MinHeight:'63'}:{MinHeight:'58'}}
const factory={GetElement: args=>h(Card,{Header:'Factory '+args.Data.Name})}
</script>
