<script setup>
import {ref,h} from 'vue'
import {DataTemplate,TextBlock} from '../src/index.ts'
const header=ref({Title:'Header A'}),items=ref([{Id:'a',Label:'Alpha'},{Id:'b',Label:'Beta'}]),index=ref(0),selected=ref(null),group=ref(null)
const alternate=h(DataTemplate,{}, {default:()=>h(TextBlock,{Text:'{Binding Id}'})})
</script>
<template><Page><Page.Resources><DataTemplate x:Key="ItemData"><StackPanel Orientation="Horizontal"><TextBlock Text="{Binding Label}"/></StackPanel></DataTemplate></Page.Resources><StackPanel Spacing="12">
 <Button id="header-change" @Click="header={Title:'Header B'}">Header change</Button>
 <Button id="template-change" @Click="group.ItemTemplate=alternate">Template change</Button>
 <RadioButtons id="radios" ref="group" :Header="header" :ItemsSource="items" ItemTemplate="{StaticResource ItemData}" v-model:SelectedIndex="index" v-model:SelectedItem="selected"><RadioButtons.HeaderTemplate><DataTemplate><TextBlock Text="{Binding Title}"/></DataTemplate></RadioButtons.HeaderTemplate></RadioButtons>
 <RadioButtons id="inline" Header="Inline"><RadioButton Content="First"/><RadioButton Content="Second"/></RadioButtons>
 <TextBlock id="status" :Text="index+'|'+(selected?.Id??'')"/>
</StackPanel></Page></template>
