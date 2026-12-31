<template>
  <main style="display:grid; gap: 20px; width: 360px; padding: 40px">
    <TextBox id="text" Text="sample text" />
    <PasswordBox id="password" Password="secret" />
    <NumberBox id="number" Value="22" />
    <AutoSuggestBox id="suggest" Text="sample" />
    <RichEditBox id="rich" />
    <TextBlock id="plain" Text="Selectable text" IsTextSelectionEnabled="True" />
    <DatePicker id="date" />
    <TimePicker id="time" />
    <CalendarDatePicker id="calendar" />
    <button id="dialog-open" @click="dialog.ShowAsync()">Dialog</button>
    <ContentDialog ref="dialog" Title="Example" PrimaryButtonText="OK" CloseButtonText="Cancel" DefaultButton="Primary" />
    <input id="native-text" value="previous input" />
    <button id="menu-open" @click.prevent="menu.ShowAt($event.currentTarget)">Menu</button>
    <MenuFlyout ref="menu" AreOpenCloseAnimationsEnabled="False"><MenuFlyoutItem Text="First"/><MenuFlyoutItem Text="Second"/></MenuFlyout>
    <button id="command-open" @click.prevent="command.ShowAt($event.currentTarget)">Command</button>
    <CommandBarFlyout ref="command" AreOpenCloseAnimationsEnabled="False"><CommandBarFlyout.SecondaryCommands><AppBarButton Label="First"/><AppBarButton Label="Second"/></CommandBarFlyout.SecondaryCommands></CommandBarFlyout>
    <button id="fly-open" @click.prevent="fly.ShowAt($event.currentTarget)">Flyout</button>
    <Flyout ref="fly" AreOpenCloseAnimationsEnabled="False"><Button Content="First"/><Button Content="Second"/></Flyout>
    <button id="popup-open" @click.prevent="pop=true">Popup</button>
    <Popup :IsOpen="pop" IsLightDismissEnabled="True" @Closed="pop=false"><Popup.Child><div><Button Content="First"/><Button Content="Second"/></div></Popup.Child></Popup>
  </main>
</template>
<script setup>
import {ref} from 'vue'
import {TextBox, PasswordBox, NumberBox, AutoSuggestBox, RichEditBox, TextBlock, MenuFlyout, CommandBarFlyout, AppBarButton, Flyout, Popup, Button, DatePicker, TimePicker, CalendarDatePicker, ContentDialog} from '../src/index.ts'
import { MenuFlyoutItem } from '../src/components/MenuFlyoutItems'
const menu=ref(null), command=ref(null), fly=ref(null), pop=ref(false), dialog=ref(null)
</script>
