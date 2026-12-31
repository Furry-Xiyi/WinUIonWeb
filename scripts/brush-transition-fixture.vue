<script setup>
import {ref} from 'vue'
import {createBrushTransition} from '../src/components/BrushTransition'
import {createSolidColorBrush} from '../src/components/brushCore'
const make=color=>createSolidColorBrush(color)
const current=ref(make('Red'))
const transition=createBrushTransition('0:0:0.6')
</script>
<template>
<StackPanel Spacing="8">
  <Button id="blue" @Click="current=make('Blue')">Blue</Button>
  <Button id="green" @Click="current=make('Lime')">Green</Button>
  <Button id="mutate" @Click="current.Color='Yellow'">Mutate</Button>
  <Grid id="grid" Width="140" Height="40" :Background="current"><Grid.BackgroundTransition><BrushTransition Duration="0:0:0.6"/></Grid.BackgroundTransition></Grid>
  <Border id="border" Width="140" Height="40" :Background="current" :BackgroundTransition="transition"/>
  <ContentPresenter id="presenter" Width="140" Height="40" :Background="current"><ContentPresenter.BackgroundTransition><BrushTransition Duration="0:0:0.6"/></ContentPresenter.BackgroundTransition></ContentPresenter>
  <StackPanel id="panel" Width="140" Height="40" :Background="current" :BackgroundTransition="transition"/>
  <Canvas id="canvas" Width="140" Height="40" :Background="current" :BackgroundTransition="transition"/>
  <RelativePanel id="relative" Width="140" Height="40" :Background="current"><RelativePanel.BackgroundTransition><BrushTransition Duration="0:0:0.6"/></RelativePanel.BackgroundTransition></RelativePanel>
  <InfoBarPanel id="infobar-panel" Width="140" Height="40" :Background="current"><InfoBarPanel.BackgroundTransition><BrushTransition Duration="0:0:0.6"/></InfoBarPanel.BackgroundTransition><TextBlock Text="Panel"/></InfoBarPanel>
  <VariableSizedWrapGrid id="variable" Width="140" Height="40" ItemWidth="60" ItemHeight="30" :Background="current"><VariableSizedWrapGrid.BackgroundTransition><BrushTransition Duration="0:0:0.6"/></VariableSizedWrapGrid.BackgroundTransition><TextBlock Text="Tile"/></VariableSizedWrapGrid>
</StackPanel>
</template>
