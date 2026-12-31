<script setup>
import {ref,h} from 'vue'
import {DataTemplate,StackPanel,TextBlock} from '../src/index.ts'
const count=ref(0),last=ref(''),allow=ref(true),content=ref({Label:'Alpha',Important:false}),clicks=ref(0)
const command={CanExecute:()=>allow.value,Execute:parameter=>{count.value++;last.value=String(parameter)}}
const selector={SelectTemplate:item=>h(DataTemplate,{}, {default:()=>h(StackPanel,{class:item.Important?'important-templated':'normal-templated'},{default:()=>[h(TextBlock,{Text:'{Binding Label}'})]})})}
</script>
<template><Page><StackPanel Spacing="8">
 <Button id="change" @Click="content={Label:'Beta',Important:true}">Change</Button>
 <Button id="allow" @Click="allow=!allow">Allow</Button>
 <CheckBox id="checkrelease" Content="Release" :Command="command" CommandParameter="checkrelease" @Click="clicks++"/>
 <CheckBox id="checkpress" Content="Press" ClickMode="Press" :Command="command" CommandParameter="checkpress" @Click="clicks++"/>
 <CheckBox id="checkhover" Content="Hover" ClickMode="Hover" :Command="command" CommandParameter="checkhover" @Click="clicks++"/>
 <CheckBox id="checktemplate" :Content="content" :ContentTemplateSelector="selector"/>
 <RadioButton id="radiorelease" Content="Radio Release" GroupName="test" :Command="command" CommandParameter="radiorelease" @Click="clicks++"/>
 <RadioButton id="radiopress" Content="Radio Press" GroupName="test" ClickMode="Press" :Command="command" CommandParameter="radiopress" @Click="clicks++"/>
 <RadioButton id="radiohover" Content="Radio Hover" GroupName="test" ClickMode="Hover" :Command="command" CommandParameter="radiohover" @Click="clicks++"/>
 <RadioButton id="radiotemplate" GroupName="other" :Content="content" :ContentTemplateSelector="selector"/>
 <TextBlock id="result" :Text="count+'|'+last+'|'+clicks"/>
</StackPanel></Page></template>
