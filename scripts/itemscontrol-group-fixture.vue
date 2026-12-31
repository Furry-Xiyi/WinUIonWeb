<script setup>
import {ref,h,markRaw} from 'vue'
import {DataTemplate,TextBlock,StackPanel} from '../src/index.ts'
import {ItemsPanelTemplate} from '../src/components/CollectionProperties'
const alternateGroups=ref([{Key:'Custom group',Records:['Record A','Record B']}])
const groups=ref([{Key:'One',Items:['Alpha','Beta']},{Key:'Empty',Items:[]},{Key:'Two',Items:['Gamma','Delta']}]),hide=ref(true)
const header=markRaw(h(DataTemplate,{}, {default:()=>h(TextBlock,{Text:'{Binding Key}',class:'group-header'})}))
const panel=markRaw(h(ItemsPanelTemplate,{}, {default:()=>h(StackPanel,{Orientation:'Horizontal',Spacing:8})}))
const selector={SelectGroupStyleCore:(g,n)=>({HeaderTemplate:header,Panel:panel,HidesIfEmpty:hide.value})}
</script>
<template><Page>
 <Page.Resources><CollectionViewSource x:Name="groupedView" IsSourceGrouped="True" Source="{x:Bind groups, Mode=OneWay}"/><CollectionViewSource x:Name="alternateView" IsSourceGrouped="True" ItemsPath="Records" Source="{x:Bind alternateGroups, Mode=OneWay}"/></Page.Resources>
 <StackPanel Spacing="8">
  <Button id="toggle" @Click="hide=!hide">Toggle</Button>
  <Button id="add" @Click="groups[0].Items.push('Epsilon')">Add</Button>
  <ItemsControl id="grouped" ItemsSource="{x:Bind groupedView.View, Mode=OneWay}" :GroupStyleSelector="selector">
    <ItemsControl.ItemTemplate><DataTemplate><TextBlock class="group-item" Text="{Binding}"/></DataTemplate></ItemsControl.ItemTemplate>
  </ItemsControl>
  <GridView id="custom-grid" Height="160" ItemsSource="{x:Bind alternateView.View, Mode=OneWay}"/>
  <ListView id="custom-list" Height="160" ItemsSource="{x:Bind alternateView.View, Mode=OneWay}"/>
  <ItemsControl id="plain" :ItemsSource="['Plain','Data']"><ItemsControl.ItemTemplate><DataTemplate><TextBlock class="plain-item" Text="{Binding}"/></DataTemplate></ItemsControl.ItemTemplate></ItemsControl>
 </StackPanel>
</Page></template>
