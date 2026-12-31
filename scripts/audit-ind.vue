<template><Page><StackPanel Width="600">
<TextBlock id="default" Text="{x:Bind label}"/><TextBlock id="once" Text="{x:Bind label, Mode=OneTime}"/><TextBlock id="one" Text="{x:Bind label, Mode=OneWay}"/>
<TextBox id="lost" Text="{x:Bind draft, Mode=TwoWay, UpdateSourceTrigger=LostFocus}"/>
<TextBox id="exp" Text="{x:Bind draft2, Mode=TwoWay, UpdateSourceTrigger=Explicit}"/>
<Button x:Name="btn" id="b" Content="OK" Width="120" IsEnabledChanged="onEnabled" Click="onClick" PointerPressed="onPress" PointerReleased="onRelease"/>
<SettingsCard x:Name="card" id="card" IsClickEnabled="True" Header="before" Background="Red" Click="onClick"/>
<SettingsExpander x:Name="ex" id="ex" Header="beforeE" Expanded="onExpand" Collapsed="onCollapse"><SettingsExpander.Items><SettingsCard Header="inner"/></SettingsExpander.Items></SettingsExpander>
<WrapPanel x:Name="wp" id="wp" Width="300" StretchChild="Last"><Border Width="50" Height="22"/><Border Height="22"><TextBlock Text="zzz"/></Border></WrapPanel>
<WrapPanel id="alias" Width="300" ItemsStretch="Last"><Border Width="50" Height="22"/><Border Height="22"><TextBlock Text="zzz"/></Border></WrapPanel>
<SwitchPresenter id="s1" x:Name="s1" :Value="2"><Case Value="2" Content="match"/><Case IsDefault="True" Content="fallback"/></SwitchPresenter>
<SwitchPresenter id="s2" Value="other"><Case IsDefault="True" Content="first"/><Case IsDefault="True" Content="last"/></SwitchPresenter>
<Border id="solid" Width="100" Height="25"><Border.Background><SolidColorBrush Color="Red" Opacity="0.25"/></Border.Background></Border>
<Border id="grad" Width="100" Height="25"><Border.Background><LinearGradientBrush><LinearGradientBrush.GradientStops><GradientStop Color="Red" Offset="0"/><GradientStop Color="Blue" Offset="1"/></LinearGradientBrush.GradientStops></LinearGradientBrush></Border.Background></Border>
<Button id="obj" Content="obj"><Button.Background><SolidColorBrush Color="Red" Opacity="0.25"/></Button.Background></Button>
<TableView x:Name="tab" id="tab" :ItemsSource="rows" FrozenColumnCount="1" SelectionChanged="onSelect"><TableView.Columns><TableViewTextColumn Header="Name" Binding="{Binding Name}" Width="130"/></TableView.Columns></TableView>
</StackPanel></Page></template>
<script setup>
import {ref,shallowReactive,provide} from 'vue'
import {xamlNameScopeKey} from '../src/index'
const names=shallowReactive({});provide(xamlNameScopeKey,names)
const label=ref("A"),draft=ref("D"),draft2=ref("E"),rows=ref([{Name:'Z'},{Name:'A'}]),events=[]
const log=(k)=>(s,a)=>events.push([k,Object.entries(names).find(([n,v])=>v===s)?.[0],a?.NewValue,a?.OldValue,s?.SelectedIndex,s?.SelectedItem?.Name,typeof a?.GetCurrentPoint])
const onEnabled=log('enabled'),onClick=log('click'),onPress=log('pressed'),onRelease=log('released'),onExpand=log('expanded'),onCollapse=log('collapsed'),onSelect=log('selected')
window.pr={label,draft,draft2,names,events}
</script>
