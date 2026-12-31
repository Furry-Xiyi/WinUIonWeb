<script setup>
import {ref} from 'vue'
const items=ref([{Meta:{Code:'a',Name:'Alpha'},Alt:'A'},{Meta:{Code:'b',Name:'Beta'},Alt:'B'},{Meta:{Code:'c',Name:'Gamma'},Alt:'C'}]),list=ref(null),grid=ref(null),box=ref(null),control=ref(null)
const listValue=ref('b'),gridValue=ref('b'),boxValue=ref('b'),multiValue=ref('b')
const focusList=ref(null),focusGrid=ref(null),focusChanges=ref(0)
const output=()=>[listValue.value,gridValue.value,boxValue.value].join('|')
const apiValue=()=>[list.value?.SelectedValue,grid.value?.SelectedValue,box.value?.SelectedValue].join('|')
</script>
<template><Page><StackPanel Spacing="10">
 <Button id="set" @Click="listValue='c';gridValue='c';boxValue='c'">Set</Button>
 <Button id="api" @Click="list.SelectedValue='a';grid.SelectedValue='a';box.SelectedValue='a'">API</Button>
 <Button id="path" @Click="list.DisplayMemberPath='Alt';grid.DisplayMemberPath='Alt';box.DisplayMemberPath='Alt';control.DisplayMemberPath='Alt'">Path</Button>
 <Button id="missing" @Click="listValue='missing';gridValue='missing';boxValue='missing'">No match</Button>
 <ListView id="list" ref="list" Height="140" :ItemsSource="items" DisplayMemberPath="Meta.Name" SelectedValuePath="Meta.Code" v-model:SelectedValue="listValue"/>
 <GridView id="grid" ref="grid" Height="110" :ItemsSource="items" DisplayMemberPath="Meta.Name" SelectedValuePath="Meta.Code" v-model:SelectedValue="gridValue"/>
 <ListBox id="box" ref="box" Height="140" :ItemsSource="items" DisplayMemberPath="Meta.Name" SelectedValuePath="Meta.Code" v-model:SelectedValue="boxValue"/>
 <ItemsControl id="control" ref="control" :ItemsSource="items" DisplayMemberPath="Meta.Name"/>
 <ListView id="literal" Height="100" :ItemsSource="items" DisplayMemberPath="Meta.Name" SelectedValuePath="Meta.Code" SelectedValue="b"/>
 <ListBox id="multi" SelectionMode="Multiple" Height="140" :ItemsSource="items" DisplayMemberPath="Meta.Name" SelectedValuePath="Meta.Code" v-model:SelectedValue="multiValue"/>
 <ListBox id="focus-list" SingleSelectionFollowsFocus="False" Height="140" :ItemsSource="items" DisplayMemberPath="Meta.Name" SelectedValuePath="Meta.Code" SelectedValue="b"/>
 <ListView id="follow-default-list" Height="120" :ItemsSource="items" DisplayMemberPath="Meta.Name" SelectedIndex="0" @SelectionChanged="focusChanges++"/>
 <GridView id="follow-default-grid" Height="120" :ItemsSource="items" DisplayMemberPath="Meta.Name" SelectedIndex="0" @SelectionChanged="focusChanges++"/>
 <ListView id="follow-false-list" ref="focusList" Height="120" :ItemsSource="items" DisplayMemberPath="Meta.Name" SelectedIndex="0" SingleSelectionFollowsFocus="False" @SelectionChanged="focusChanges++"/>
 <GridView id="follow-false-grid" ref="focusGrid" Height="120" :ItemsSource="items" DisplayMemberPath="Meta.Name" SelectedIndex="0" SingleSelectionFollowsFocus="False" @SelectionChanged="focusChanges++"/>
 <Button id="enable-focus-follow" @Click="focusList.SingleSelectionFollowsFocus=true;focusGrid.SingleSelectionFollowsFocus=true">Enable follow</Button>
 <TextBlock id="focus-changes" :Text="String(focusChanges)"/>
 <TextBlock id="result" :Text="output()"/>
 <TextBlock id="api-result" :Text="apiValue()"/>
</StackPanel></Page></template>
