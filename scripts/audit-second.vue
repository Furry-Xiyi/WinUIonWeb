<template><Page><StackPanel Width="550" Spacing="6">
<StackPanel Orientation="Horizontal"><AnimatedIcon Width="48" Height="48" FlowDirection="LeftToRight"><AnimatedIcon.Source><AnimatedFindVisualSource /></AnimatedIcon.Source></AnimatedIcon><AnimatedIcon Width="48" Height="48" FlowDirection="RightToLeft" MirroredWhenRightToLeft="False"><AnimatedIcon.Source><AnimatedFindVisualSource /></AnimatedIcon.Source></AnimatedIcon><AnimatedIcon Width="48" Height="48" FlowDirection="RightToLeft" MirroredWhenRightToLeft="True"><AnimatedIcon.Source><AnimatedFindVisualSource /></AnimatedIcon.Source></AnimatedIcon></StackPanel><InkToolbar x:Name="ink" Orientation="Vertical" EraseAllClicked="erased" ActiveToolChanged="tool" :TargetInkCanvas="inktarget"/><Button id="fg" Content="Brush"><Button.Foreground><SolidColorBrush Color="#FF0000"/></Button.Foreground></Button>
<Button id="attr" Foreground="#FF0000" Content="Brush" />
<TextBlock id="property"><TextBlock.Text><Binding Path="Msg"/></TextBlock.Text></TextBlock>
<StackPanel :DataContext="ctx"><TextBlock id="object"><TextBlock.Text><Binding Path="Msg"/></TextBlock.Text></TextBlock><TextBlock id="binding" Text="{Binding Msg}"/><TextBox id="explicit" Text="{Binding Msg,Mode=TwoWay,UpdateSourceTrigger=Explicit}"/></StackPanel>
<Border id="parent" PointerPressed="atParent" PreviewKeyDown="preview" KeyDown="keydown" PointerWheelChanged="wheel"><Button id="target" Content="test" PointerPressed="pressed" Click="click"/></Border>
<ItemsRepeater x:Name="rep" id="rep" Width="170" :ItemsSource="items"><ItemsRepeater.Layout><WrapLayout x:Name="layout" HorizontalSpacing="{x:Bind spacing, Mode=OneWay}" VerticalSpacing="12"/></ItemsRepeater.Layout><ItemsRepeater.ItemTemplate><DataTemplate><Border Width="70" Height="22" Background="Teal"/></DataTemplate></ItemsRepeater.ItemTemplate></ItemsRepeater>
<TableView x:Name="tab" id="table" :ItemsSource="items" Sorting="sorting" Sorted="sorted"><TableView.Columns><TableViewTextColumn Header="Name" Binding="{Binding Name}" Width="130"/></TableView.Columns></TableView>
</StackPanel></Page></template>
<script setup>
import {ref,shallowReactive,provide} from 'vue'
import {xamlNameScopeKey} from '../src/index'
const names=shallowReactive({});provide(xamlNameScopeKey,names)
const items=ref([{Name:'Z'},{Name:'A'},{Name:'B'}]),spacing=ref(10),ctx=ref({Msg:'hello'}),events=[]
const log=k=>(s,a)=>events.push([k,s?.constructor?.name,a?.constructor?.name,typeof a?.GetCurrentPoint,a?.Handled])
const inktarget={InkPresenter:{StrokeContainer:{Clear(){events.push('clear')}},UpdateDefaultDrawingAttributes(){}}},erased=log('erased'),tool=log('tool');const atParent=log('parent'),preview=log('preview'),pressed=log('pressed'),click=log('click'),keydown=log('key'),wheel=log('wheel'),sorted=log('sorted')
function sorting(s,a){events.push('sorting');a.Cancel=true}
window.test={names,events,ctx,spacing}
</script>

