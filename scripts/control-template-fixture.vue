<script setup>
import {ref} from 'vue'
const label=ref('Hello'),bg=ref('Red'),count=ref(0)
</script>
<template>
<Page><Page.Resources>
  <ControlTemplate x:Key="StyledButtonTemplate" TargetType="Button"><Border class="keyed-custom" Background="{TemplateBinding Background}" Padding="10"><ContentPresenter Content="{TemplateBinding Content}" /></Border></ControlTemplate>
  <Style x:Key="CustomStyle" TargetType="Button"><Setter Property="Template" Value="{StaticResource StyledButtonTemplate}"/></Style>
</Page.Resources>
<StackPanel Spacing="8">
 <Button id="direct" Width="150" :Background="bg" :Content="label" @Click="count++">
   <Button.Template><ControlTemplate TargetType="Button"><Border class="custom-visual" Background="{TemplateBinding Background}" Padding="10"><ContentPresenter Content="{TemplateBinding Content}"/></Border></ControlTemplate></Button.Template>
 </Button>
 <Button id="keyed" Style="{StaticResource CustomStyle}" Content="Keyed" Background="Blue" @Click="count++"/>
 <ToggleButton id="toggle" Content="Toggle" IsThreeState="False">
   <ToggleButton.Template><ControlTemplate TargetType="ToggleButton"><Border class="toggle-custom"><StackPanel><ContentPresenter Content="{TemplateBinding Content}"/><TextBlock Text="{TemplateBinding IsChecked}"/></StackPanel></Border></ControlTemplate></ToggleButton.Template>
 </ToggleButton>
 <RepeatButton id="repeat" Content="Repeat" Delay="120" Interval="70" @Click="count++">
   <RepeatButton.Template><ControlTemplate TargetType="RepeatButton"><Border class="repeat-custom"><ContentPresenter Content="{TemplateBinding Content}"/></Border></ControlTemplate></RepeatButton.Template>
 </RepeatButton>
 <Button id="update" @Click="label='Updated';bg='Green'">Update</Button>
 <TextBlock id="count" :Text="String(count)"/>
</StackPanel></Page>
</template>
