<script setup>
import {ref,computed} from 'vue'
const updated=ref(false)
const resources=computed(()=>({LocalSize:updated.value?26:18,LocalStyle:{TargetType:'TextBlock',Setters:{Foreground:'Green',FontSize:updated.value?26:18}}}))
</script>
<template>
 <Page>
  <Page.Resources>
   <x:Double x:Key="LocalSize">12</x:Double>
  </Page.Resources>
  <StackPanel Spacing="8">
   <Button id="change" @Click="updated=!updated">Change</Button>
   <Button id="host">
    <Button.Resources><x:Double x:Key="LocalSize">20</x:Double><Style x:Key="InnerStyle" TargetType="TextBlock"><Setter Property="FontWeight" Value="Bold"/><Setter Property="FontSize" Value="{StaticResource LocalSize}"/></Style></Button.Resources>
    <TextBlock id="local" Style="{StaticResource InnerStyle}" Text="Local resource"/>
   </Button>
   <Border id="directHost" :Resources="resources">
    <TextBlock id="direct" Style="{StaticResource LocalStyle}" Text="Object resource" />
   </Border>
   <TextBlock id="outer" FontSize="{StaticResource LocalSize}" Text="Outer resource"/>
   <StackPanel>
    <StackPanel.Resources><Style TargetType="TextBlock"><Setter Property="FontSize" Value="24"/></Style></StackPanel.Resources>
    <TextBlock id="implicit" Text="Implicit"/><TextBlock id="explicit" FontSize="16" Text="Explicit"/>
   </StackPanel>
  </StackPanel>
 </Page>
</template>
