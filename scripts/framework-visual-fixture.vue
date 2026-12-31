<template>
 <Page>
  <StackPanel Width="480" Spacing="12" Padding="16">
   <Border x:Name="ClipBorder" id="clip" Width="100" Height="60" Background="Red">
    <Border.Clip><RectangleGeometry x:Name="ClipGeometry" Rect="10,5,55,30" /></Border.Clip>
    <TextBlock Text="Clip region" />
   </Border>
   <Border id="rotate" Width="100" Height="60" Background="Blue" RenderTransformOrigin="0.5,0.5">
    <Border.RenderTransform><RotateTransform x:Name="AngleTransform" Angle="15" /></Border.RenderTransform>
   </Border>
   <Border id="group" Width="80" Height="50" Background="Green" style="transform:translateX(3px)">
    <Border.RenderTransform><TransformGroup><TransformGroup.Children>
      <ScaleTransform ScaleX="2" ScaleY="1" />
      <TranslateTransform X="20" Y="5" />
    </TransformGroup.Children></TransformGroup></Border.RenderTransform>
   </Border>
   <Border id="matrix" Width="80" Height="50" Background="Orange" :TransformMatrix="[1,0,0,0,0,1,0,0,0,0,1,0,12,7,0,1]" />
   <Border id="attribute" Width="100" Height="60" Background="Blue" :Clip="{Rect:'4,6,40,30'}" :RenderTransform="{Kind:'CompositeTransform',TranslateX:4,ScaleX:1.5,ScaleY:1}" />
   <Button id="update" Content="Update" Click="update" />
   <Button id="clear" Content="Clear" Click="clear" />
  </StackPanel>
 </Page>
</template>
<script setup>
import {shallowReactive,provide} from 'vue'
import {xamlNameScopeKey} from '../src'
const names=shallowReactive({});provide(xamlNameScopeKey,names)
function update(){names.ClipGeometry.Rect='0,0,30,20';names.AngleTransform.Angle=45}
function clear(){names.ClipBorder.Clip=null}
</script>
