<script setup>
import {ref} from 'vue'
const listItems=ref(['A','B','C','D']),gridItems=ref(['A','B','C','D'])
const list=ref(),grid=ref(),swipeList=ref(),swipeGrid=ref()
const updateList=value=>listItems.value=value,updateGrid=value=>gridItems.value=value
window.listInteraction={listItems,gridItems,list,grid,swipeList,swipeGrid}
</script>
<template>
<Page><StackPanel Spacing="16">
 <StackPanel Orientation="Horizontal" Spacing="16">
  <ListView ref="list" class="reorder-list" Width="220" Height="250" :ItemsSource="listItems" ReorderMode="Enabled" @update:ItemsSource="updateList"/>
  <GridView ref="grid" class="reorder-grid" Width="320" Height="250" :ItemsSource="gridItems" ReorderMode="Enabled" @update:ItemsSource="updateGrid"><GridView.ItemsPanel><ItemsPanelTemplate><ItemsWrapGrid ItemWidth="85" ItemHeight="85"/></ItemsPanelTemplate></GridView.ItemsPanel><GridView.ItemTemplate><DataTemplate><Border Width="70" Height="70" Background="LightBlue"><TextBlock Text="{Binding}"/></Border></DataTemplate></GridView.ItemTemplate></GridView>
 </StackPanel>
 <StackPanel Orientation="Horizontal" Spacing="16">
  <ListView ref="swipeList" class="swipe-list" Width="220" Height="170" :ItemsSource="['A','B']" SelectedItem="A"/>
  <GridView ref="swipeGrid" class="swipe-grid" Width="320" Height="170" :ItemsSource="['A','B']" SelectedItem="A"><GridView.ItemsPanel><ItemsPanelTemplate><ItemsWrapGrid ItemWidth="100" ItemHeight="80"/></ItemsPanelTemplate></GridView.ItemsPanel><GridView.ItemTemplate><DataTemplate><Border Width="90" Height="70" Background="LightBlue"><TextBlock Text="{Binding}"/></Border></DataTemplate></GridView.ItemTemplate></GridView>
 </StackPanel>
</StackPanel></Page>
</template>