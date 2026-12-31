<script setup>
import {ref} from 'vue'
const header=ref({Label:'Header A'}),footer=ref('Footer A'),list=ref(null),grid=ref(null)
const items=Array.from({length:18},(_,i)=>'Item '+i)
</script>
<template><Page><Page.Resources><DataTemplate x:Key="HeaderData"><TextBlock Text="{Binding Label}"/></DataTemplate></Page.Resources><StackPanel Spacing="10">
<Button id="update" @Click="header={Label:'Header B'};footer='Footer B'">Update</Button>
<Button id="api" @Click="list.Header={Label:'Header C'};grid.Footer='Footer C'">API</Button>
<ListView id="list" ref="list" Width="340" Height="220" :ItemsSource="items" :Header="header" :Footer="footer">
 <ListView.HeaderTemplate><DataTemplate><TextBlock Text="{Binding Label}"/></DataTemplate></ListView.HeaderTemplate>
 <ListView.HeaderTransitions><ContentThemeTransition HorizontalOffset="30"/></ListView.HeaderTransitions>
 <ListView.FooterTransitions><ContentThemeTransition VerticalOffset="16"/></ListView.FooterTransitions>
</ListView>
<GridView id="grid" ref="grid" Width="340" Height="220" :ItemsSource="items" :Header="header" :Footer="footer" HeaderTemplate="{StaticResource HeaderData}">
 <GridView.ItemTemplate><DataTemplate><TextBlock Text="{Binding}" Width="120" Height="44"/></DataTemplate></GridView.ItemTemplate>
 <GridView.FooterTemplate><DataTemplate><TextBlock Text="{Binding}"/></DataTemplate></GridView.FooterTemplate>
 <GridView.HeaderTransitions><ContentThemeTransition HorizontalOffset="-24"/></GridView.HeaderTransitions>
 <GridView.FooterTransitions><ContentThemeTransition VerticalOffset="-16"/></GridView.FooterTransitions>
</GridView>
<ListView id="inline" Width="340" Height="180">
 <ListView.Header><TextBlock Text="Inline header"/></ListView.Header>
 <ListViewItem Content="Inline item"/>
 <ListView.Footer><TextBlock Text="Inline footer"/></ListView.Footer>
</ListView>
<GridView id="inline-grid" Width="340" Height="180">
 <GridView.Header><TextBlock Text="Inline grid header"/></GridView.Header>
 <GridViewItem Content="Inline grid item"/>
 <GridView.Footer><TextBlock Text="Inline grid footer"/></GridView.Footer>
</GridView>
</StackPanel></Page></template>
