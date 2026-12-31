<script setup>
import {ref} from 'vue'
const pivot=ref(null),items=ref([{Label:'One',Important:false},{Label:'Two',Important:true}])
const blue={TargetType:'PivotItem',Setters:{Background:'Blue',Padding:'20',Margin:'0'}}
const red={TargetType:'PivotItem',Setters:{Background:'Red',Padding:'8',Margin:'0'}}
const selector={SelectStyleCore:item=>item.Important?blue:red}
</script>
<template><Page><StackPanel Spacing="10">
 <Button id="replace" @Click="pivot.ItemContainerStyle={TargetType:'PivotItem',Setters:{Background:'Green',Padding:'10',Margin:'0'}}">Replace</Button>
 <Pivot id="pivot" ref="pivot" :ItemsSource="items" :ItemContainerStyleSelector="selector" DisplayMemberPath="Label" Height="180">
  <Pivot.ItemContainerTransitions><TransitionCollection><EntranceThemeTransition FromHorizontalOffset="33" IsStaggeringEnabled="False"/></TransitionCollection></Pivot.ItemContainerTransitions>
 </Pivot>
 <Pivot id="inline" Height="130">
  <Pivot.ItemContainerStyle><Style TargetType="PivotItem"><Setter Property="Background" Value="Red"/><Setter Property="Padding" Value="12"/></Style></Pivot.ItemContainerStyle>
  <PivotItem Header="Inline" Background="Yellow"><TextBlock Text="Local override"/></PivotItem>
 </Pivot>
</StackPanel></Page></template>
