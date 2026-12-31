<template>
  <Page>
    <StackPanel Spacing="4">
      <TextBlock id="lexical-display" Text="{x:Bind label, Mode=OneWay}" />
      <Button id="lexical-button" Content="Change" Click="change" />
      <TextBox id="lexical-input" Text="{x:Bind label, Mode=TwoWay, UpdateSourceTrigger=PropertyChanged}" />
      <SettingsCard Header="{x:Bind label}"><SettingsCard.Content><TextBlock id="lexical-nested" Text="{x:Bind LabelProjection()}" /></SettingsCard.Content></SettingsCard>
    </StackPanel>
  </Page>
</template>
<script setup>
import {ref} from 'vue'
const label=ref('first')
function change(){label.value='second'}
function LabelProjection(){return label.value+'!'}
</script>
