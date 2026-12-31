<script setup>
import {ref} from 'vue'
const combo=ref(null),count=ref(0),text=ref('')
const replacement={TargetType:'TextBox',Setters:{FontSize:22,Foreground:'Green',MaxLength:6,Height:44,Padding:'12,6,38,6'}}
</script>
<template><Page><StackPanel Spacing="10">
 <Button id="replace" @Click="combo.TextBoxStyle=replacement">Replace</Button>
 <TextBlock id="submitted" :Text="text"/>
 <ComboBox id="combo" ref="combo" Width="260" IsEditable="True" :ItemsSource="['Alpha','Beta']" @TextSubmitted="(_,a)=>text=a.Text">
  <ComboBox.TextBoxStyle><Style TargetType="TextBox"><Setter Property="FontSize" Value="18"/><Setter Property="Foreground" Value="Red"/><Setter Property="MaxLength" Value="4"/><Setter Property="Padding" Value="10,5,38,5"/><Setter Property="Height" Value="42"/><Setter Property="TextAlignment" Value="Center"/></Style></ComboBox.TextBoxStyle>
 </ComboBox>
 <ComboBox id="regular" Width="240" :ItemsSource="['Alpha','Beta']" SelectedIndex="0"><ComboBox.TextBoxStyle><Style TargetType="TextBox"><Setter Property="FontSize" Value="30"/></Style></ComboBox.TextBoxStyle></ComboBox>
</StackPanel></Page></template>
