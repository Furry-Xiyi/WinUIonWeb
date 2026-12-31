<script setup>
import {createLinearGradientBrush} from '../src/components/LinearGradientBrush'
import {createGradientStop as stop} from '../src/components/RadialGradientBrush.vue'
const transform=createLinearGradientBrush();transform.StartPoint={X:0,Y:0};transform.EndPoint={X:1,Y:0};transform.RelativeTransform={Kind:'RotateTransform',Angle:90,CenterX:.5,CenterY:.5};transform.GradientStops.Append(stop({Color:'Red',Offset:0}));transform.GradientStops.Append(stop({Color:'Blue',Offset:1}));
const shared=createLinearGradientBrush();shared.StartPoint={X:.2,Y:.4};shared.EndPoint={X:.8,Y:.4};shared.SpreadMethod='Reflect';shared.Opacity=.8
shared.GradientStops.Append(stop({Color:'Red',Offset:0}));shared.GradientStops.Append(stop({Color:'Green',Offset:1}))
</script>
<template>
 <StackPanel Spacing="10">
  <Button id="mutate" @Click="shared.GradientStops.GetAt(1).Color='Blue'">Mutate</Button>
  <Border id="background" Width="160" Height="80" :Background="shared"><TextBlock Text="Content" /></Border>
  <Rectangle id="rect" Width="160" Height="80" :Fill="shared"/>
  <Ellipse id="ellipse" Width="160" Height="80" :Fill="shared"/>
  <TextBlock id="text" FontSize="32" :Foreground="shared" Text="Gradient"/>
  <Line id="stroke" X1="0" Y1="0" X2="140" Y2="30" StrokeThickness="8" :Stroke="shared"/>
  <RelativePanel id="relative" Width="160" Height="50" :Background="shared"><TextBlock Text="Panel" /></RelativePanel>
  <AppBarButton id="appbar" Width="160" Height="52" :Background="shared" Label="AppBar"/>
  <TextBox id="input" Width="160" :Background="shared" Text="Input"/>
  <Border id="transformed" Width="160" Height="80" :Background="transform"/>
  <Rectangle id="transformed-rect" Width="160" Height="80" :Fill="transform" />
  <Border id="nested-transform" Width="160" Height="80"><Border.Background><LinearGradientBrush StartPoint="0,0" EndPoint="1,0"><LinearGradientBrush.RelativeTransform><RotateTransform Angle="90" CenterX="0.5" CenterY="0.5"/></LinearGradientBrush.RelativeTransform><LinearGradientBrush.Transform><TranslateTransform X="0" Y="10"/></LinearGradientBrush.Transform><GradientStop Color="Red" Offset="0"/><GradientStop Color="Blue" Offset="1"/></LinearGradientBrush></Border.Background></Border>
  <Button id="change-transform" @Click="transform.RelativeTransform.Angle=270">Rotate</Button>
  <Border id="property" Width="160" Height="80">
   <Border.Background><LinearGradientBrush StartPoint="0,10" EndPoint="100,10" MappingMode="Absolute" SpreadMethod="Repeat" ColorInterpolationMode="ScRgbLinearInterpolation"><GradientStop Offset="0" Color="Red"/><GradientStop Offset="1" Color="Blue"/></LinearGradientBrush></Border.Background>
  </Border>
 </StackPanel>
</template>

