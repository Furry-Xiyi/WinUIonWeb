<script setup>
import {ref,computed} from 'vue'
const alternate=ref(false)
const direct=computed(()=>({TargetType:'Button',Setters:{Width:alternate.value?'200':'150',Content:alternate.value?'Updated content':'Object content',Height:'42'}}))
</script>
<template>
 <Page>
  <Page.Resources>
   <Style x:Key="BaseStyle" TargetType="Button" BasedOn="{StaticResource AccentButtonStyle}">
    <Setter Property="Width" Value="160"/><Setter Property="Height" Value="48"/><Setter Property="Content" Value="Base content"/>
   </Style>
   <Style x:Key="DerivedStyle" TargetType="Button" BasedOn="{StaticResource BaseStyle}">
    <Setter Property="Content" Value="Derived content"/><Setter Property="Width" Value="180"/>
   </Style>
  </Page.Resources>
  <StackPanel Spacing="5">
   <Button id="change" @Click="alternate=true">Change</Button>
   <Button id="derived" Style="{StaticResource DerivedStyle}" Width="175"/>
   <Button id="object" :Style="direct"/>
   <Button id="plain" Style="{StaticResource AccentButtonStyle}">Plain accent</Button>
  </StackPanel>
 </Page>
</template>
