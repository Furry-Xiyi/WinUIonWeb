<script setup>
import {ref,h} from 'vue'
import {DataTemplate,TextBlock} from '../src/index.ts'
const bar=ref(null),data=ref({Label:'Alpha',Special:false}),count=ref(0)
const first=h(DataTemplate,{}, {default:()=>h(TextBlock,{Text:'{Binding Label}',class:'normal'})})
const special=h(DataTemplate,{}, {default:()=>h(TextBlock,{Text:'{Binding Label}',class:'special'})})
const selector={SelectTemplate:item=>item.Special?special:first}
</script>
<template><Page><StackPanel Spacing="8">
 <Button id="change" @Click="data={Label:'Beta',Special:true}">Change</Button>
 <Button id="off" @Click="bar.LightDismissOverlayMode=2">Off</Button>
 <Button id="on" @Click="bar.LightDismissOverlayMode=1">On</Button>
 <TextBlock id="count" :Text="String(count)"/>
 <CommandBar ref="bar" :Content="data" :ContentTemplateSelector="selector" LightDismissOverlayMode="On" DefaultLabelPosition="Right">
  <CommandBar.ContentTransitions><TransitionCollection><ContentThemeTransition HorizontalOffset="44"/></TransitionCollection></CommandBar.ContentTransitions>
  <CommandBar.CommandBarOverflowPresenterStyle><Style TargetType="CommandBarOverflowPresenter"><Setter Property="Padding" Value="10"/><Setter Property="Background" Value="#FFCCDD"/><Setter Property="Width" Value="240"/><Setter Property="FontSize" Value="17"/><Setter Property="CornerRadius" Value="12"/></Style></CommandBar.CommandBarOverflowPresenterStyle>
  <CommandBar.PrimaryCommands><AppBarButton Label="Primary" Icon="Accept" @Click="count++"/></CommandBar.PrimaryCommands>
  <CommandBar.SecondaryCommands><AppBarButton Label="Secondary" @Click="count++"/></CommandBar.SecondaryCommands>
 </CommandBar>
 <CommandBar id="direct" Content="Plain"><CommandBar.ContentTemplate><DataTemplate><TextBlock Text="{Binding}" class="direct-template"/></DataTemplate></CommandBar.ContentTemplate></CommandBar>
</StackPanel></Page></template>
