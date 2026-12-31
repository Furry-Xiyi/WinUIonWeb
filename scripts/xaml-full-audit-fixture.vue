<template>
  <Page>
    <Page.Resources>
      <XamlUICommand x:Key="ProbeCmd" Label="Run command" ExecuteRequested="runCommand" />
    </Page.Resources>
    <StackPanel Width="700" Spacing="10">
      <XamlPlainWidget/>
      <Button id="resource-command" Command="{StaticResource ProbeCmd}" Content="Run command" />
      <UserControl><UserControl.Content><TextBlock id="user-control" Text="UserControl content" /></UserControl.Content></UserControl>
      <ContentPresenter id="inline-presenter" Content="{x:Bind rows[0]}"><ContentPresenter.ContentTemplate><DataTemplate><TextBlock Text="{x:Bind Name}" /></DataTemplate></ContentPresenter.ContentTemplate></ContentPresenter>
      <TextBlock id="command-count" Text="{x:Bind cmdCount, Mode=OneWay}" />
      <tabular:TableView id="table" Height="260" ItemsSource="{x:Bind rows, Mode=OneWay}" IsReadOnly="False" Sorted="sortChanged">
        <tabular:TableView.Columns>
          <tabular:TableViewTextColumn Header="Name" Binding="{Binding Name}" Width="170" />
          <tabular:TableViewTemplateColumn Header="Readout" SortMemberPath="Count" Width="130">
            <tabular:TableViewTemplateColumn.CellTemplate>
              <DataTemplate><TextBlock Text="{x:Bind Count}" /></DataTemplate>
            </tabular:TableViewTemplateColumn.CellTemplate>
          </tabular:TableViewTemplateColumn>
        </tabular:TableView.Columns>
      </tabular:TableView>
      <ListBox id="inline-list" SelectedIndex="0"><ListBoxItem Content="First item" /><ListBoxItem><TextBlock Text="Second item" /></ListBoxItem></ListBox>
      <ListView id="inline-list-view" Height="100"><ListView.Items><ListViewItem Content="ListView item" /></ListView.Items></ListView>
      <AnimatedVisualPlayer id="xaml-player" AutoPlay="False" PlaybackRate="0" Height="48" />
      <TextBlock id="sort-event" Text="{x:Bind sortName, Mode=OneWay}" />
      <PagerControl id="pager" NumberOfPages="5" SelectedPageIndex="{x:Bind selected, Mode=TwoWay}" SelectedIndexChanged="pagerChanged" DisplayMode="ButtonPanel" />
      <TextBlock id="pager-result" Text="{x:Bind selected, Mode=OneWay}" />
      <TextBlock id="pager-event" Text="{x:Bind pagerEvent, Mode=OneWay}" />
      <Button id="change-rows" Content="More" Click="more" />
    </StackPanel>
  </Page>
</template>
<script setup>
import {ref} from 'vue'
import XamlPlainWidget from './xaml-plain-widget.vue'
const rows=ref([{Name:'Zulu',Count:9},{Name:'Alpha',Count:2}]);const sortName=ref(''),cmdCount=ref(0),selected=ref(1),pagerEvent=ref(0)
function sortChanged(sender,args){sortName.value=args.Column.Header+':'+args.Direction}
function runCommand(){cmdCount.value++}
function pagerChanged(){pagerEvent.value++}
function more(){rows.value=[{Name:'Omega',Count:8}]}
</script>

