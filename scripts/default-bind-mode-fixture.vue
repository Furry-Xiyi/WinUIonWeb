<script setup>
import {ref,shallowReactive,provide} from 'vue'
import {xamlNameScopeKey} from '../src/index'
const names=shallowReactive({});provide(xamlNameScopeKey,names)
const SliderValue=ref(20),NumberValue=ref(20),Text=ref('initial'),Checked=ref(false),Override=ref(30),One=ref(25),Nested=ref(35),Self=ref(40),Direct=ref(45),Runtime=ref('runtime'),Wrapper=ref(50)
window.modeFixture={names,SliderValue,NumberValue,Text,Checked,Override,One,Nested,Self,Direct,Runtime,Wrapper}
</script>
<template><Page><StackPanel Width="450" Spacing="5">
<StackPanel x:DefaultBindMode="TwoWay">
  <Slider id="slider" Value="{x:Bind SliderValue}"/>
  <NumberBox id="number" Value="{x:Bind NumberValue}"/>
  <TextBox id="textbox" Text="{x:Bind Text}"/>
  <CheckBox id="checkbox" IsChecked="{x:Bind Checked}"/>
  <Slider id="override" Value="{x:Bind Override,Mode=OneWay}"/>
  <StackPanel x:DefaultBindMode="OneTime">
    <Slider id="one" Value="{x:Bind One}"/>
    <StackPanel x:DefaultBindMode="OneWay"><Slider id="nested" Value="{x:Bind Nested}"/></StackPanel>
  </StackPanel>
  <StackPanel :DataContext="{Runtime}"><TextBox id="runtime" Text="{Binding Runtime}"/></StackPanel>
</StackPanel>
<Slider id="self" x:DefaultBindMode="TwoWay" Value="{x:Bind Self}"/>
<Slider id="direct" Value="{x:Bind Direct}"/>
<div x:DefaultBindMode="TwoWay"><Slider id="wrapper" Value="{x:Bind Wrapper}"/></div>
</StackPanel></Page></template>
