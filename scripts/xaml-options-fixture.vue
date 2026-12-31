<template>
  <Page>
    <Page.Resources><DataTemplate x:Key="HeaderData"><TextBlock Text="{Binding Title}" /></DataTemplate></Page.Resources>
    <StackPanel Width="650" Spacing="8">
      <Slider id="slider-inline" Header="{x:Bind headerData}" Width="400"><Slider.HeaderTemplate><DataTemplate><TextBlock Text="{Binding Title}" /></DataTemplate></Slider.HeaderTemplate></Slider>
      <Slider id="slider-resource" Header="{x:Bind headerData}" HeaderTemplate="{StaticResource HeaderData}" Width="400"/>
      <ToggleSwitch id="switch-template" IsOn="{x:Bind enabled, Mode=TwoWay}" Header="{x:Bind headerData}" HeaderTemplate="{StaticResource HeaderData}" OnContent="{x:Bind onData}" OffContent="{x:Bind offData}">
        <ToggleSwitch.OnContentTemplate><DataTemplate><TextBlock Text="{Binding Title}" /></DataTemplate></ToggleSwitch.OnContentTemplate>
        <ToggleSwitch.OffContentTemplate><DataTemplate><TextBlock Text="{Binding Title}" /></DataTemplate></ToggleSwitch.OffContentTemplate>
      </ToggleSwitch>
      <ToggleSwitch id="switch-inline"><ToggleSwitch.Header><TextBlock Text="Inline title"/></ToggleSwitch.Header><ToggleSwitch.OffContent><TextBlock Text="Inline off"/></ToggleSwitch.OffContent><ToggleSwitch.OnContent><TextBlock Text="Inline on"/></ToggleSwitch.OnContent></ToggleSwitch>
      <ToggleSwitch id="switch-default" Header="Regular" OnContent="Enabled" OffContent="Disabled"/>
      <ListView id="multi-no-box" Height="100" SelectionMode="Multiple" IsMultiSelectCheckBoxEnabled="False" ItemsSource="{x:Bind rows}" />
      <ListView id="multi-box" Height="110" SelectionMode="Multiple" IsMultiSelectCheckBoxEnabled="True" ItemsSource="{x:Bind rows}" />
    <TextBox id="xaml-text-align" HorizontalTextAlignment="Right" TextReadingOrder="DetectFromContent" Text="Sample" SelectionHighlightColorWhenNotFocused="#123456" Width="256"/>
      <TextBox id="xaml-text-align-legacy" TextAlignment="Center" Text="Legacy" Width="256"/>
      <ScrollBar id="xaml-scroll" Width="16" Height="120" Minimum="0" Maximum="100" Value="30" ViewportSize="20" IndicatorMode="MouseIndicator" Scroll="onScroll" />
      <TextBlock id="scroll-result" Text="{x:Bind scrollResult}"/>
    <WrapPanel id="toolkit-wrap" Width="210" HorizontalSpacing="10" VerticalSpacing="7"><Border Width="80" Height="35"/><Border Width="80" Height="35"/><Border Width="80" Height="35"/></WrapPanel>
      <LayoutPanel id="toolkit-wrap-layout" Width="210"><LayoutPanel.Layout><WrapLayout HorizontalSpacing="10" VerticalSpacing="7"/></LayoutPanel.Layout><Border Width="80" Height="35"/><Border Width="80" Height="35"/><Border Width="80" Height="35"/></LayoutPanel>
      <ItemsRepeater id="repeater-wrap" Width="210" ItemsSource="{x:Bind wrapRows}"><ItemsRepeater.Layout><WrapLayout HorizontalSpacing="10" VerticalSpacing="7"/></ItemsRepeater.Layout><ItemsRepeater.ItemTemplate><DataTemplate><Border Width="80" Height="35"><TextBlock Text="{Binding}"/></Border></DataTemplate></ItemsRepeater.ItemTemplate></ItemsRepeater>
    </StackPanel>
  </Page>
</template>
<script setup>
import {ref} from 'vue'
const headerData=ref({Title:'Rich header'}), onData=ref({Title:'Rich on'}), offData=ref({Title:'Rich off'}), rows=ref(['A','B']),enabled=ref(false),scrollResult=ref(''),wrapRows=ref(['A','B','C','D','E'])
function onScroll(sender,args){scrollResult.value=args.ScrollEventType+':'+args.NewValue}
</script>
