<script setup>
import {ref,provide,shallowReactive} from 'vue'
import {xamlNameScopeKey} from '../src/components/xamlRuntime'
const names=shallowReactive({}),data=ref(['Alpha','Beta','Gamma']),plain=['One','Two','Three'];provide(xamlNameScopeKey,names)
const list=ref(null),grid=ref(null),box=ref(null),combo=ref(null),flip=ref(null),off=ref(null),plainBox=ref(null)
window.currencyFixture={names,data,list,grid,box,combo,flip,off,plainBox}
</script>
<template><Page><Page.Resources><CollectionViewSource x:Name="shared" Source="{x:Bind data, Mode=OneWay}"/></Page.Resources>
 <StackPanel Spacing="5"><TextBlock id="current" Text="{x:Bind shared.View.CurrentItem, Mode=OneWay}"/>
 <ListView ref="list" id="list" Height="125" Width="270" ItemsSource="{x:Bind shared.View, Mode=OneWay}"/>
 <GridView ref="grid" id="grid" Height="95" Width="350" ItemsSource="{x:Bind shared.View, Mode=OneWay}"/>
 <ListBox ref="box" id="box" Height="125" Width="270" ItemsSource="{x:Bind shared.View, Mode=OneWay}"/>
 <ComboBox ref="combo" id="combo" Width="200" ItemsSource="{x:Bind shared.View, Mode=OneWay}"/>
 <FlipView ref="flip" id="flip" Width="240" Height="80" ItemsSource="{x:Bind shared.View, Mode=OneWay}"/>
 <ListBox ref="off" id="off" Height="100" Width="270" ItemsSource="{x:Bind shared.View, Mode=OneWay}" IsSynchronizedWithCurrentItem="False"/>
 <ListBox ref="plainBox" id="plain" Height="100" Width="270" :ItemsSource="plain" IsSynchronizedWithCurrentItem="True"/>
 </StackPanel></Page></template>
