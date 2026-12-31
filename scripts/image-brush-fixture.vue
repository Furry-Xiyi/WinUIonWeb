<script setup>
import {createImageBrush} from '../src/components/ImageBrush'
const solid = color=>'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="40"><rect width="80" height="40" fill="'+color+'"/></svg>')
const red=solid('red'),green=solid('lime'),blue=solid('blue')
const transformed=createImageBrush();transformed.ImageSource=red;transformed.Stretch='Fill';transformed.Transform={Kind:'TranslateTransform',X:80,Y:0}
const brush=createImageBrush();brush.ImageSource=red;brush.Opacity=.5;brush.Stretch='Uniform';brush.AlignmentY='Bottom'
</script>
<template>
 <StackPanel Spacing="8" Background="White">
  <Button id="change-image" @Click="brush.ImageSource=green">Change</Button>
  <Border id="image-bg" Width="160" Height="120" :Background="brush"><TextBlock Text="Content" Foreground="Black" /></Border>
  <Rectangle id="image-rect" Width="160" Height="120" :Fill="brush" />
  <Ellipse id="image-ellipse" Width="160" Height="120" :Fill="brush" />
  <TextBlock id="image-text" Text="Brush" FontSize="32" :Foreground="brush" />
  <Line id="image-line" X1="5" Y1="10" X2="145" Y2="10" StrokeThickness="10" :Stroke="brush"/>
  <Rectangle id="image-outline" Width="160" Height="120" :Fill="brush" :Stroke="brush" StrokeThickness="8"/>
  <Ellipse id="ellipse-stroke" Width="160" Height="120" Fill="White" :Stroke="brush" StrokeThickness="12"/>
  <Border id="image-transform" Width="160" Height="120" :Background="transformed" />
  <Rectangle id="image-transform-stroke" Width="160" Height="120" Fill="White" :Stroke="transformed" StrokeThickness="12"/>
  <Border id="property-image" Width="160" Height="120">
    <Border.Background><ImageBrush Stretch="None" AlignmentX="Right" AlignmentY="Bottom"><ImageBrush.ImageSource><BitmapImage :UriSource="blue"/></ImageBrush.ImageSource></ImageBrush></Border.Background>
  </Border>
 </StackPanel>
</template>
