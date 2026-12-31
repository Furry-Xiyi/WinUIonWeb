<template>
  <main style="display:grid; gap:16px; padding:24px; width:440px">
    <Button id="before" Content="Before"/>
    <Button id="dialog-open" Content="Dialog" @Click="show"/>
    <Button id="menu-open" Content="Menu" @Click="menu.ShowAt(documentTarget())"/>
    <TextBox id="field" Text="sample text"/>
    <AutoSuggestBox id="suggest" :ItemsSource="['Alpha','Beta']" />
    <input id="auto-dialog" @input="show" placeholder="Open on text input" />
    <Button id="after" Content="After"/>
    <ContentDialog ref="dialog" Title="Automatic notice" CloseButtonText="Close" DefaultButton="Close">
      <ContentDialog.Content>
        <StackPanel Spacing="12">
          <CheckBox id="check" Content="Don't show again" />
          <Button id="dialog-action" Content="Continue" />
        </StackPanel>
      </ContentDialog.Content>
    </ContentDialog>
    <MenuFlyout ref="menu" AreOpenCloseAnimationsEnabled="False">
      <MenuFlyoutItem Text="First"/><MenuFlyoutItem Text="Second"/>
    </MenuFlyout>
  </main>
</template>
<script setup>
import {ref,onMounted,nextTick} from 'vue'
import {Application, FocusVisualKind, Button, ContentDialog, StackPanel, CheckBox, TextBox, AutoSuggestBox, MenuFlyout} from '../src/index.ts'
import {MenuFlyoutItem} from '../src/components/MenuFlyoutItems'
const dialog=ref(null), menu=ref(null)
const documentTarget=()=>document.querySelector('#menu-open')
const show=()=>dialog.value.ShowAsync()
onMounted(async ()=>{
  await nextTick()
  window.focusOriginFixture={show,showMenu:()=>menu.value.ShowAt(documentTarget()),Application,FocusVisualKind}
  void show()
})
</script>

