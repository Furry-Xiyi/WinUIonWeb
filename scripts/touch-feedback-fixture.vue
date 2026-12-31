<script setup>
import { ref } from 'vue'
const rows = ['One', 'Two', 'Three']
const items = [
  { Content: 'First', Tag: 'first' },
  { Content: 'Second', Tag: 'second' },
  { Content: 'Disabled', Tag: 'disabled', IsEnabled: false },
  { Content: 'Group', Tag: 'group', MenuItems: [{ Content: 'Child', Tag: 'child' }] }
]
const nav = ref(null)
const topItems = items.concat(Array.from({ length: 8 }, (_, i) => ({ Content: 'More ' + i, Tag: 'more-' + i })))
window.feedback = { nav }
</script>

<template>
  <div class="samples">
    <div>
      <NavigationView ref="nav" Width="500" Height="430" PaneDisplayMode="Left" IsPaneOpen="True"
        :MenuItemsSource="items" :SelectedItem="items[0]" :FooterMenuItemsSource="[{ Content: 'Footer', Tag: 'footer' }]" />
      <NavigationView Width="500" Height="140" PaneDisplayMode="Top"
        :MenuItemsSource="topItems" :SelectedItem="items[0]" />
      <NumberBox SpinButtonPlacementMode="Compact" Value="2" Width="180" />
    </div>
    <div class="column">
      <ListBox :ItemsSource="rows" SelectedIndex="0" Height="145" />
      <ListView :ItemsSource="rows" Height="150" />
      <RatingControl Value="1" />
      <RatingControl Value="1" IsReadOnly="True" />
      <TextBox PlaceholderText="Text" />
      <AutoSuggestBox :ItemsSource="rows" PlaceholderText="Search" />
    </div>
    <div class="column">
      <Button Content="Button" />
      <CheckBox Content="Check" />
      <CheckBox Content="Disabled" IsEnabled="False" />
      <RadioButton Content="Radio" />
      <Expander Header="Details" />
      <ComboBox :ItemsSource="rows" />
      <ToggleSwitch />
      <CalendarDatePicker />
      <button id="plain">Plain HTML</button>
      <GridView :ItemsSource="rows" Height="125" />
      <TreeView :ItemsSource="rows" Height="135" />
    </div>
  </div>
</template>
