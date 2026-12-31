<template><Page><Grid Height="750" Width="690">
 <ComboBox id="upper" Width="200" IsEditable="True" SelectedIndex="2" :ItemsSource="items" HorizontalAlignment="Left" VerticalAlignment="Top" Margin="10.3,40.4,0,0"/>
 <ComboBox id="middle" Width="200" IsEditable="True" SelectedIndex="2" :ItemsSource="items" HorizontalAlignment="Left" VerticalAlignment="Top" Margin="10,360,0,0"/>
 <ComboBox id="lower" Width="200" IsEditable="True" SelectedIndex="2" :ItemsSource="items" HorizontalAlignment="Left" VerticalAlignment="Top" Margin="10,560,0,0"/>
 <ComboBox id="capped" Width="200" MaxDropDownHeight="140" IsEditable="True" SelectedIndex="2" :ItemsSource="items" HorizontalAlignment="Left" VerticalAlignment="Top" Margin="10,655,0,0"/>
 <ComboBox id="upper-regular" Width="200"  SelectedIndex="2" :ItemsSource="items" HorizontalAlignment="Left" VerticalAlignment="Top" Margin="235.4,40.4,0,0"/>
<ComboBox id="middle-regular" Width="200"  SelectedIndex="2" :ItemsSource="items" HorizontalAlignment="Left" VerticalAlignment="Top" Margin="235.4,360,0,0"/>
<ComboBox id="lower-regular" Width="200"  SelectedIndex="2" :ItemsSource="items" HorizontalAlignment="Left" VerticalAlignment="Top" Margin="235.4,560,0,0"/>
<ComboBox id="capped-regular" Width="200" MaxDropDownHeight="140" SelectedIndex="2" :ItemsSource="items" HorizontalAlignment="Left" VerticalAlignment="Top" Margin="235.4,655,0,0"/>
<ComboBox id="last" Width="160" IsEditable="True" SelectedIndex="13" :ItemsSource="items" HorizontalAlignment="Left" VerticalAlignment="Top" Margin="475,40,0,0"/>
<ComboBox id="first" Width="160" SelectedIndex="0" :ItemsSource="items" HorizontalAlignment="Left" VerticalAlignment="Top" Margin="475,655,0,0"/>
<ComboBox id="rtl" Width="160" FlowDirection="RightToLeft" IsEditable="True" SelectedIndex="7" :ItemsSource="items" HorizontalAlignment="Left" VerticalAlignment="Top" Margin="475,360,0,0"/>
<ComboBox id="none" Width="160" :ItemsSource="items" HorizontalAlignment="Left" VerticalAlignment="Top" Margin="475,560,0,0"/>
</Grid></Page></template>
<script setup>
const items=[8,9,10,11,12,14,16,18,20,24,28,36,48,72]
</script>
