# Settings controls

`SettingsCard` and `SettingsExpander` implement the web equivalents of the
Windows Community Toolkit settings controls. They preserve the library's
existing Gallery appearance and accept XAML-style Vue property elements as
well as Vue slots. See the official [SettingsCard](https://learn.microsoft.com/en-us/dotnet/communitytoolkit/windows/settingscontrols/settingscard)
and [SettingsExpander](https://learn.microsoft.com/en-us/dotnet/communitytoolkit/windows/settingscontrols/settingsexpander)
examples and the [Toolkit source](https://github.com/CommunityToolkit/Windows/tree/main/components/SettingsControls).

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { SettingsCard, SettingsExpander, FontIcon, ToggleSwitch, TextBlock, Button } from 'winuionweb'
const notifications = ref(false)
const sound = ref(true)
</script>

<template>
  <SettingsCard Header="Notifications" Description="Choose whether to receive notifications">
    <SettingsCard.HeaderIcon>
      <FontIcon Glyph="&#xE7ED;" />
    </SettingsCard.HeaderIcon>
    <SettingsCard.Content>
      <ToggleSwitch v-model:IsOn="notifications" />
    </SettingsCard.Content>
  </SettingsCard>
  <SettingsExpander Header="Advanced settings" Description="Additional options">
    <!-- Like Toolkit XAML, Content (including bare children) is the header action. -->
    <SettingsExpander.Content>
      <Button Content="Reset" />
    </SettingsExpander.Content>
    <!-- Items is the expanded collection and can contain nested cards/expanders. -->
    <SettingsExpander.Items>
      <SettingsCard Header="Sound">
        <ToggleSwitch v-model:IsOn="sound" />
      </SettingsCard>
      <SettingsExpander Header="More">
        <SettingsExpander.Items>
          <SettingsCard Header="Details" />
        </SettingsExpander.Items>
      </SettingsExpander>
    </SettingsExpander.Items>
    <SettingsExpander.ItemsFooter>
      <TextBlock Text="Settings are saved automatically." />
    </SettingsExpander.ItemsFooter>
  </SettingsExpander>
</template>
```

## SettingsCard

Header, Description, HeaderIcon, Content, ActionIcon, ContentTemplate accept
property elements. The eight Toolkit-specific properties (Header, Description,
HeaderIcon, ContentAlignment, IsClickEnabled, IsActionIconVisible, ActionIcon,
ActionIconToolTip) are supported. Use `ContentAlignment="Right"` (default),
`Left`, or `Vertical`; `Left` suppresses the header region. Interactive cards
support keyboard activation, click/command parameters and disabled state, and
child controls remain independently interactive. The control's common layout
and automation properties use WinUI on Web conventions.

## SettingsExpander

The expander supports Header, Description, HeaderIcon, Content, Items,
ItemsHeader, ItemsFooter, ItemsSource, ItemTemplate, ItemContainerStyleSelector
and IsExpanded. Use `v-model:IsExpanded` for Vue state or XAML-style binding.
The Expanded/Collapsed lifecycle events work on both pointer and keyboard
activation. Items can be direct UI elements, source objects, or items rendered
via a DataTemplate/selector/factory under the library's web runtime. Resources
and property-element syntax are registered by the Vue plugin. The existing
`Expander` continues to treat its bare children as expanded content; it is not
silently reinterpreted as a `SettingsExpander`.

These are Vue/DOM implementations of the Toolkit behavior, not WinRT binary
components. Native UI Automation types, C# dependency-property metadata, and
native template-part handles are represented by the library's existing web
runtime rather than by Windows APIs.
