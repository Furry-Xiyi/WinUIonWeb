<template>
  <Page>
    <StackPanel Width="520" Spacing="8">
      <Button id="change" Content="Change bindings" Click="change" />
      <ToggleSwitch x:Name="StateSwitch" id="named-switch" Header="Switch" Visibility="{x:Bind visibility, Mode=OneWay}" Opacity="{x:Bind alpha, Mode=OneWay}" IsHitTestVisible="{x:Bind hit, Mode=OneWay}" FlowDirection="{x:Bind flow, Mode=OneWay}" Tag="original" AutomationProperties.Name="Switch label" AutomationProperties.HelpText="Switch hint" TabIndex="3" Width="200" Height="68" FontSize="18" />
      <Border Name="ContextOwner" Width="200" DataContext="{x:Bind context, Mode=OneWay}">
        <TextBlock id="context-label" Text="{Binding Title}" />
      </Border>
      <Rectangle id="transform" Width="70" Height="40" Fill="Red" Translation="4,5,0" Scale="1.2,1.3,1" Rotation="12" RenderTransformOrigin="0.5,0.5" />
      <StackPanel id="inert-panel" IsEnabled="False"><Button id="disabled-child" Content="Not interactive" /></StackPanel>
      <ToggleSwitch v-if="show" id="life" Width="{x:Bind lifeWidth, Mode=OneWay}" Loaded="load" Unloaded="unload" SizeChanged="resize" RequestedTheme="Dark" AutomationProperties.FullDescription="Full switch description" AutomationProperties.IsDataValidForForm="False" Language="zh-CN" />
      <TextBlock id="life-status" :Text="lifeStatus" />
      <Button id="life-width" Content="Resize" @Click="lifeWidth=240" />
      <Button id="life-remove" Content="Remove" @Click="show=false" />
      <StackPanel id="focus-scope" TabFocusNavigation="Cycle" XYFocusKeyboardNavigation="Enabled" Orientation="Horizontal" Spacing="8">
        <Button id="focus-a" Content="A" FocusVisualPrimaryBrush="#13579B" FocusVisualPrimaryThickness="4" />
        <Button id="focus-b" Content="B" />
        <Button id="focus-c" Content="C" />
      </StackPanel>
      <StackPanel id="explicit-scope" XYFocusKeyboardNavigation="Enabled" Orientation="Horizontal" Spacing="8">
        <Button id="target-a" Content="A" XYFocusRight="{Binding ElementName=TargetC}" />
        <Button id="target-b" Content="B" />
        <Button x:Name="TargetC" id="target-c" Content="C" XYFocusLeft="{Binding ElementName=TargetA}" />
        <Button x:Name="TargetA" id="target-d" Content="D" />
      </StackPanel>
      <Grid id="strategy-scope" XYFocusKeyboardNavigation="Enabled" Width="350" Height="220" style="position:relative;">
        <Button x:Name="StrategySource" id="strategy-projection" Content="P" XYFocusRightNavigationStrategy="Projection" Width="40" Height="32" style="position:absolute;left:0;top:0" />
        <Button id="strategy-near" Content="N" Width="40" Height="32" style="position:absolute;left:55px;top:150px" />
        <Button id="strategy-middle" Content="M" Width="40" Height="32" style="position:absolute;left:100px;top:60px" />
        <Button id="strategy-aligned" Content="F" Width="40" Height="32" style="position:absolute;left:200px;top:0" />
      </Grid>
      <TextBlock id="contrast-auto" Text="Auto contrast" HighContrastAdjustment="Auto" Opacity="0.3" Foreground="Red" />
      <TextBlock id="contrast-none" Text="Custom contrast" HighContrastAdjustment="None" Opacity="0.3" Foreground="Red" />
      <TextBlock id="contrast-zero" Text="Zero contrast" HighContrastAdjustment="Auto" Opacity="0" />
      <StackPanel style="--TextScaleFactor:1.5">
        <FontIcon id="scale-icon" Glyph="&#xE700;" FontSize="20" />
        <FontIcon id="scale-icon-off" Glyph="&#xE700;" FontSize="20" IsTextScaleFactorEnabled="False" />
      </StackPanel>
      <TextBlock id="scale-default" Text="Scaled" />
      <TextBlock id="scale-off" Text="Unscaled" IsTextScaleFactorEnabled="False" />
      <Button id="strategy-distance" Content="Primary distance" @Click="names.StrategySource.XYFocusRightNavigationStrategy='NavigationDirectionDistance'" />
      <Button id="strategy-rectilinear" Content="Taxicab distance" @Click="names.StrategySource.XYFocusRightNavigationStrategy='RectilinearDistance'" />
      <Button id="pointer-keep" Content="Keep focus" />
      <Button id="pointer-no-focus" AllowFocusOnInteraction="False" Content="Do not steal focus" Click="pointerInvoked" />
      <TextBlock id="pointer-output" :Text="pointerStatus" />
      <StackPanel Orientation="Horizontal" Spacing="20">
        <Border id="drag-source" Width="100" Height="50" Background="#ffbbbb" CanDrag="True" DragStarting="startDrag" DropCompleted="endDrag"><TextBlock Text="Drag me" /></Border>
        <Border id="drag-target" Width="120" Height="50" Background="#bbffbb" AllowDrop="True" DragOver="acceptDrag" Drop="dropDrag"><TextBlock Text="Drop here" /></Border>
      </StackPanel>
      <TextBlock id="drag-output" :Text="dragStatus" />
      <Button id="named-change" Content="Assign named common properties" Click="assign" />
      <TextBlock id="tag-status" Text="{x:Bind status, Mode=OneWay}" />
    </StackPanel>
  </Page>
</template>
<script setup>
import {ref,shallowReactive,provide} from 'vue'
import {xamlNameScopeKey} from '../src/index'
const names=shallowReactive({});provide(xamlNameScopeKey,names)
const pointerStatus=ref(''),dragStatus=ref('')
function pointerInvoked(){pointerStatus.value='invoked'}
function startDrag(sender,args){args.Data.SetText('WinUI drag payload');args.Data.RequestedOperation='Copy'}
function acceptDrag(sender,args){if(args.DataView.Contains('Text'))args.AcceptedOperation='Copy'}
async function dropDrag(sender,args){dragStatus.value=await args.DataView.GetTextAsync()}
function endDrag(sender,args){ /* native browser completes the operation */ }
const show=ref(true), lifeWidth=ref(160), lifeStatus=ref(''),loaded=ref(0),unloaded=ref(0),lastSize=ref(0)
function updateStatus(){lifeStatus.value=loaded.value+'|'+unloaded.value+'|'+lastSize.value}
function load(){loaded.value++;updateStatus()}
function unload(){unloaded.value++;updateStatus()}
function resize(sender,args){lastSize.value=args.NewSize.Width;updateStatus()}
const visibility=ref('Visible'),alpha=ref(.4),hit=ref(false),flow=ref('RightToLeft'),context=ref({Title:'Original data'}),status=ref('')
function change(){visibility.value='Collapsed';alpha.value=.7;hit.value=true;flow.value='LeftToRight';context.value={Title:'New data'}}
function assign(){const s=names.StateSwitch;const c=names.ContextOwner;if(!s||!c){status.value='missing names';return} s.Tag='updated';s.Opacity=.25;c.DataContext={Title:'Named data'};status.value=String(s.Tag)}
</script>
