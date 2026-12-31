<script setup>
import {ref,h,provide} from 'vue'
import {DataTemplate,StackPanel,TextBlock} from '../src/index.ts'
import {xamlScopeKey} from '../src/components/xamlRuntime'
const dialog=ref(null), tipOpen=ref(false), anchor=ref(null)
const value=ref({Label:'Item A',Warning:false}),clicks=ref(0)
const make=(name)=>h(DataTemplate,{}, {default:()=>h(StackPanel,{class:name},{default:()=>[h(TextBlock,{Text:'{Binding Label}'})]})})
const other=()=>make('alternate-template')
const selector={SelectTemplate(item,container){if(!container||!item)return undefined;return make(item.Warning?'warning-template':'normal-template')}}
const standaloneSelector=item=>item.Warning?make('warning-template'):make('normal-template')
const explicit=make('explicit-template')
provide(xamlScopeKey,{selector,value,standaloneSelector})
</script>
<template><Page><StackPanel Spacing="6">
 <button id="change" @click="value={Label:'Item B',Warning:true}">Change</button>
 <ContentPresenter id="presenter" :Content="value" :ContentTemplateSelector="selector"/>
 <Button id="button" :Content="value" :ContentTemplateSelector="selector" @Click="clicks++"/>
 <ToggleButton id="toggle" :Content="value" :ContentTemplateSelector="selector"/>
 <RepeatButton id="repeat" :Content="value" :ContentTemplateSelector="selector"/>
 <HyperlinkButton id="link" :Content="value" :ContentTemplateSelector="selector"/>
 <DropDownButton id="dropdown" :Content="value" :ContentTemplateSelector="selector"/>
 <SplitButton id="split" :Content="value" :ContentTemplateSelector="selector"/>
 <ToggleSplitButton id="togglesplit" :Content="value" :ContentTemplateSelector="selector"/>
 <Button id="precedence" :Content="value" :ContentTemplate="explicit" :ContentTemplateSelector="selector"/>
 <Button id="xaml" Content="{x:Bind value}" ContentTemplateSelector="{x:Bind selector}"/>
 <ContentPresenter id="function" :Content="value" :ContentTemplateSelector="standaloneSelector"/>
 <Button id="property" :Content="value"><Button.ContentTemplateSelector><DataTemplateSelector :SelectTemplate="standaloneSelector"/></Button.ContentTemplateSelector></Button>
 <ContentPresenter id="property2" :Content="value"><ContentPresenter.ContentTemplateSelector><DataTemplateSelector :SelectTemplate="standaloneSelector"/></ContentPresenter.ContentTemplateSelector></ContentPresenter>
 <PivotItem id="pivotitem" :Content="value" :ContentTemplateSelector="selector" Height="36"/><TabView id="tabs" Height="105" SelectedIndex="0"><TabViewItem Header="One" :Content="value" :ContentTemplateSelector="selector"/><TabViewItem Header="Two" :Content="value" :ContentTemplateSelector="selector"/></TabView><SwipeControl id="swipe" :Content="value" :ContentTemplateSelector="selector" Height="40"/><button id="show-dialog" @click="dialog.ShowAsync()">Dialog</button><ContentDialog ref="dialog" Title="Selector dialog" CloseButtonText="Close" :Content="value" :ContentTemplateSelector="selector"/><Button ref="anchor" id="tip-anchor" @Click="tipOpen=!tipOpen">Tip</Button><ToolTip :IsOpen="tipOpen" :PlacementTarget="anchor" :Content="value" :ContentTemplateSelector="selector"/><TextBlock id="clicks" :Text="clicks"/>
</StackPanel></Page></template>
