<script setup>
import {ref} from 'vue'
const clicks=ref(0),selected=ref(0),submitted=ref('')
</script>
<template><div style="margin:17.3px 24.3px;display:grid;gap:8.7px;width:280px">
<Button id="normal" Width="220" Height="32">Button</Button>
<Button id="accent" Width="220" Height="32" Style="{StaticResource AccentButtonStyle}">Accent</Button>
<Button id="disabled" Width="220" Height="32" IsEnabled="False">Disabled</Button>
<SplitButton id="split" Width="220" Height="32" Content="Split" :Click="()=>clicks++"><SplitButton.Flyout><MenuFlyout><MenuFlyoutItem Text="First" :Click="()=>clicks+=10"/></MenuFlyout></SplitButton.Flyout></SplitButton>
<SplitButton id="split-disabled" Width="220" Height="32" IsEnabled="False" Content="Split disabled"/>
<ToggleSplitButton id="toggle" Width="220" Height="32" Content="Toggle" IsChecked="True"/>
<ComboBox id="combo" Width="220" :ItemsSource="['Alpha','Beta','Gamma']" v-model:SelectedIndex="selected"/>
<ComboBox id="combo-disabled" Width="220" :ItemsSource="['Alpha','Beta']" SelectedIndex="0" IsEnabled="False"/>
<ComboBox id="combo-edit" Width="220" :ItemsSource="['Alpha','Beta','Gamma']" IsEditable="True" SelectedIndex="0" @TextSubmitted="(_,a)=>submitted=a.Text"/>
<ComboBox id="combo-custom" Width="220" BorderBrush="#c00000" BorderThickness="1,2,3,4" CornerRadius="7" :ItemsSource="['Alpha','Beta']" SelectedIndex="0"/>
<ComboBox id="combo-rtl" FlowDirection="RightToLeft" Width="220" :ItemsSource="['Alpha','Beta']" SelectedIndex="0"/>
<ComboBox id="combo-unrounded" Width="220" UseLayoutRounding="False" :ItemsSource="['Alpha','Beta']" SelectedIndex="0"/>
<TextBlock id="clicked" :Text="clicks"/><TextBlock id="selection" :Text="selected"/><TextBlock id="submitted" :Text="submitted"/>
</div></template>
