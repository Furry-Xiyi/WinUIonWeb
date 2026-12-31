<script setup>
import {ref,shallowReactive,provide} from 'vue'
import {xamlNameScopeKey} from '../src/index'
const names=shallowReactive({});provide(xamlNameScopeKey,names)
const rows=ref([{Name:'Z',Value:2,Id:1},{Name:'Alpha',Value:3,Id:2},{Name:'BB',Value:1,Id:3}])
const enabled=ref(true),userSort=ref(true),cancelSort=ref(true),blockKey=ref(false)
const events=[]
const comparer={Compare:(a,b)=>a.Name.length-b.Name.length}
function log(type,s,a){
  events.push({type,table:s===names.table,button:s===names.testButton,parent:s===names.parent,
    col:a?.Column?.Header??null,dir:a?.Direction??null,knownCol:a?.Column===names.nameColumn,
    oldValue:a?.OldValue??null,newValue:a?.NewValue??null,origin:a?.OriginalSource===names.testButton,
    point:typeof a?.GetCurrentPoint==='function'?a.GetCurrentPoint():null,key:a?.Key??null,
    order:s?.Columns?.map(c=>c.SortDirection)})
}
function sorting(s,a){log('sorting',s,a);a.Cancel=cancelSort.value}
function sorted(s,a){log('sorted',s,a)}
function selected(s,a){log('selected',s,a)}
function pressed(s,a){log('pressed',s,a)}
function parentPressed(s,a){log('parent',s,a)}
function preview(s,a){log('preview',s,a);if(blockKey.value)a.Handled=true}
function key(s,a){log('key',s,a)}
function wheel(s,a){log('wheel',s,a)}
function changed(s,a){log('enabled',s,a)}
function click(s,a){log('click',s,a)}
window.audit81={names,rows,enabled,userSort,cancelSort,blockKey,events}
</script>
<template><Page><StackPanel Width="600" Spacing="8">
  <TableView id="table" x:Name="table" :ItemsSource="rows" :CanUserSortColumns="userSort" Sorting="sorting" Sorted="sorted" SelectionChanged="selected" Height="180">
    <TableView.Columns>
      <TableViewTextColumn Header="Name" x:Name="nameColumn" Binding="{Binding Name}" Width="140"/>
      <TableViewTextColumn Header="Value" x:Name="valueColumn" Binding="{Binding Value}" SortCycle="DescendingAscendingNone" Width="120"/>
      <TableViewTextColumn Header="ID" Binding="{Binding Id}" CanSort="False" Width="90"/>
      <TableViewTemplateColumn Header="Length" x:Name="lengthColumn" :CustomSortComparer="comparer" Width="100"><TableViewTemplateColumn.CellTemplate><DataTemplate><TextBlock Text="{Binding Name}"/></DataTemplate></TableViewTemplateColumn.CellTemplate></TableViewTemplateColumn>
    </TableView.Columns>
  </TableView>
  <Border id="parent" x:Name="parent" PointerPressed="parentPressed" PreviewKeyDown="preview" PointerWheelChanged="wheel">
    <Button id="button" x:Name="testButton" Content="Event target" :IsEnabled="enabled" IsEnabledChanged="changed" PointerPressed="pressed" KeyDown="key" Click="click"/>
  </Border>
</StackPanel></Page></template>
