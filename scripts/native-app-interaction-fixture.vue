<script setup>
import {ref} from 'vue'
const enabled=ref(true),requests=ref(0),buttonClicks=ref(0);
Object.assign(window,{nativeFixtureState:()=>({requests:requests.value,clicks:buttonClicks.value}),disableText:()=>{enabled.value=false}})
</script>
<template>
<Page>
 <StackPanel Spacing="8">
  <div id="ordinary">Ordinary application text that cannot be selected.</div>
  <Button id="button" Content="Ordinary button" @Click="buttonClicks++" />
  <TextBlock id="not-selectable" Text="Default TextBlock is nonselectable." />
  <TextBlock id="selectable" Text="Selectable TextBlock sample." :IsTextSelectionEnabled="enabled" />
  <RichTextBlock id="rich"><Paragraph><Run Text="Native rich selectable text." /></Paragraph></RichTextBlock>
  <RichTextBlock id="rich-off" IsTextSelectionEnabled="False"><Paragraph><Run Text="Disabled rich text selection." /></Paragraph></RichTextBlock>
  <TextBox id="editor" Text="Editor text remains copyable." Width="260" />
  <input id="raw-editor" value="Raw editor remains usable." style="width:260px" />
  <div id="custom-select" data-winui-text-selection="true">Explicit custom source text.</div>
  <div id="optout" data-winui-browser-interaction>Intentional browser text region.</div>
  <Button id="popup-button" Content="Open popup"><Button.Flyout><Flyout><StackPanel><div id="popup-content">Popup ordinary text.</div><TextBlock id="popup-select" IsTextSelectionEnabled="True" Text="Selectable popup text." /></StackPanel></Flyout></Button.Flyout></Button>
  <Border id="context" Width="200" Height="40" Background="LightGray"><Border.ContextFlyout><MenuFlyout><MenuFlyoutItem Text="App context action" @Click="requests++" /></MenuFlyout></Border.ContextFlyout><TextBlock Text="Custom context target" /></Border>
 </StackPanel>
</Page>
</template>
