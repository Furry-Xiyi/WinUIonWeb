<script setup>
import { ref } from 'vue'
const invocations=ref(0)
</script>
<template>
 <StackPanel Spacing="12">
  <Button id="before">Before</Button>
  <Button id="disabledButton" IsEnabled="False" AllowFocusWhenDisabled="True" @click="invocations++">Disabled</Button>
  <CheckBox id="disabledCheck" IsEnabled="False" AllowFocusWhenDisabled="True" @Checked="invocations++" Content="Disabled check" />
  <ToggleSwitch id="disabledToggle" IsEnabled="False" AllowFocusWhenDisabled="True" @Toggled="invocations++" />
  <Button id="after">After</Button>
  <TextBlock id="count" :Text="String(invocations)" />
  <CheckBox id="aligned" Width="280" Height="100" HorizontalContentAlignment="Right" VerticalContentAlignment="Bottom"><span id="alignedText">Test content</span></CheckBox>
  <CheckBox id="ordinary" Width="280" Height="100"><span id="ordinaryText">Test content</span></CheckBox>
 </StackPanel>
</template>
