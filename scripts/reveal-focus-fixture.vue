<script setup>
import {ref} from 'vue'
import {Application,FocusVisualKind} from '../src/index.ts'
const first=ref(),second=ref(),width=ref(4),margin=ref(-5),localKind=ref('Default')
window.focusFixture={Application,FocusVisualKind,width,margin,first,second,localKind}
</script>
<template>
  <StackPanel Width="360" Margin="30" Spacing="18" XYFocusKeyboardNavigation="Enabled">
    <Button id="focus-default" ref="first" Width="120" Height="48">Default</Button>
    <Button id="focus-custom" ref="second" :FocusVisualKind="localKind" Width="140" Height="50" :FocusVisualPrimaryThickness="width" FocusVisualSecondaryThickness="2" :FocusVisualMargin="margin" FocusVisualPrimaryBrush="#ff0000" FocusVisualSecondaryBrush="#00ff00">Custom</Button>
    <Button id="focus-off" UseSystemFocusVisuals="False" Width="120" Height="48">Opt out</Button>
    <ComboBox id="focus-combo" Width="180" FocusVisualPrimaryThickness="5" FocusVisualSecondaryThickness="2" FocusVisualMargin="-7" SelectedIndex="0"><ComboBoxItem>One</ComboBoxItem><ComboBoxItem>Two</ComboBoxItem></ComboBox>
    <Slider id="focus-slider" Width="180" FocusVisualPrimaryThickness="3" FocusVisualSecondaryThickness="1" FocusVisualMargin="-4" Minimum="0" Maximum="10" Value="5"/>
  </StackPanel>
</template>