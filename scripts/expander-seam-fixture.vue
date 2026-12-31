<template>
  <main style="width: 600px; display: grid; gap: 10px; margin: 20px;">
    <Card id="outside" Header="Standalone card" />
    <Expander id="single" Header="Single" IsExpanded="True">
      <Expander.Items><Card Header="First card" /></Expander.Items>
    </Expander>
    <Expander id="multi" Header="Many" IsExpanded="True">
      <Expander.Items>
        <Card Header="First" />
        <Card Header="Second" IsClickEnabled="True" />
        <Card Header="Third" />
      </Expander.Items>
    </Expander>
    <Expander id="plain" Header="Plain" IsExpanded="True">
      <span id="plain-content">Ordinary content</span>
    </Expander>
    <SettingsExpander id="legacy" Header="Legacy" IsExpanded="True">
      <SettingsExpander.Items><SettingsCard Header="Nested legacy" /></SettingsExpander.Items>
    </SettingsExpander>
    <Expander id="withHeader" Header="Items header" IsExpanded="True">
      <Expander.ItemsHeader><div id="header-extra" style="height: 20px">Extra</div></Expander.ItemsHeader>
      <Expander.Items><Card Header="Card following header" /></Expander.Items>
      <Expander.ItemsFooter><div id="footer-extra" style="height: 20px">Footer</div></Expander.ItemsFooter>
    </Expander>
  </main>
</template>
<script setup>
import { Expander, Card, SettingsExpander, SettingsCard } from '../src/index.ts'
</script>
