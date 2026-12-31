# Reveal highlight

Reveal is opt-in. Import the normal WinUI on Web stylesheet and use a named style or assign the brushes to an ordinary button. These examples use the library's Vue XAML syntax.

```xml
<StackPanel Orientation="Horizontal" Spacing="4">
  <Button Content="Default" />
  <Button Content="Reveal" Style="{StaticResource ButtonRevealStyle}" />
  <Button Content="Brushes"
          Background="{ThemeResource SystemControlBackgroundBaseLowRevealBackgroundBrush}"
          BorderBrush="{ThemeResource SystemControlTransparentRevealBorderBrush}" />
</StackPanel>
```

The second button selects state-specific resources. The third keeps its assigned brushes across states. Both reuse Button's layout, content presenter, corner radius, border thickness and focus visual. A local `CornerRadius` or `BorderThickness` still wins. To request the original SDK's heavier stroke explicitly, use `BorderThickness="{ThemeResource ButtonRevealBorderThemeThickness}"`.

Other supported opt-ins are `RepeatButtonRevealStyle`, `ToggleButtonRevealStyle`, `DropDownButtonRevealStyle`, `AppBarButtonRevealStyle`, `AppBarToggleButtonRevealStyle` and `CommandBarRevealStyle`. CommandBar passes the choice to its app bar buttons if they have no explicit style. These are not implicit styles. List items, calendars and menu templates have no new Reveal styles in this implementation.

## Custom surfaces

```xml
<Grid BorderThickness="3"
      BorderBrush="{ThemeResource SystemControlBackgroundListMediumRevealBorderBrush}" />
<Border BorderThickness="2" Padding="16" RevealBrush.State="PointerOver">
  <Border.Background>
    <RevealBackgroundBrush Color="#FF185B76" FallbackColor="#FF414852" />
  </Border.Background>
  <Border.BorderBrush>
    <RevealBorderBrush TargetTheme="Dark" Color="Transparent" FallbackColor="#FF90B5C2" />
  </Border.BorderBrush>
  <TextBlock Text="Custom surface" Foreground="White" />
</Border>
```

A border can be lit even while its owner is in `Normal`. Buttons drive the background state from control input. On a passive Grid or Border, bind `RevealBrush.State` to `Normal`, `PointerOver` or `Pressed` in the control's state logic. A literal value pins the state. Code can instead use `RevealBrush.SetState(element, RevealBrushState.Pressed)` and `RevealBrush.GetState(element)` with a DOM element or control exposing `Element`. An explicit SetState takes precedence over the declarative state. Focus alone uses the normal system focus visual. Reveal Focus is a separate feature.

Custom brushes accept Color and FallbackColor in XAML ARGB order, TargetTheme (Light by default), Opacity and AlwaysUseFallback. TargetTheme selects the border light color. Built-in system brushes follow the nearest light/dark theme scope. Custom brush resources can also be declared in Page.Resources with x:Key. Use the unprefixed tags or the plugin's `media:` / `muxm:` aliases.

## Policy and rendering

`RevealBrush.IsEnabled` is a web-specific, application-wide switch. Setting it to false uses FallbackColor. The shared UISettings policy also disables lighting for energy saver, slow effects, disabled advanced effects and high contrast. The browser's forced-colors and reduced-transparency media queries trigger fallback where supported. Reduced motion suppresses the animated press. Windows energy and performance signals require a host adapter.

One pointer source per document updates local coordinates on animation frames, including gaps, scrolling and resizing. The two projected border radii are approximately 39 and 77 CSS pixels. Hover uses the longer side plus 12, clamped to 16–512. Press starts at 47.25 pixels, rises over 66 ms and expands up to 4.44 times its starting size. Release uses a 266 ms envelope and a held press fades over 1500 ms.

CSS gradients, a masked stroke and Web Animations approximate the native spotlights. This renderer does not run SceneLightingEffect, its noise texture or the compositor's luminance matrices. Light strength and falloff, the two intensity curves during release and edge antialiasing can differ. Positions use axis-aligned rectangles, so a rotated or perspective-transformed surface can misalign. The implementation targets modern browsers supporting Pointer Events, CSS masks, color-mix and registered CSS properties.

## References

The style names and theme resources follow UWP SDK 10.0.26100.0, `Generic/generic.xaml` (ButtonRevealStyle starts at line 22448). See the WinUI 2 [brush](https://github.com/microsoft/microsoft-ui-xaml/tree/771c6af668646e9df50a7c9c6d31710d5e8d3f5f/dev/Materials/Reveal), [lights](https://github.com/microsoft/microsoft-ui-xaml/tree/771c6af668646e9df50a7c9c6d31710d5e8d3f5f/dev/Lights) and [Gallery XAML](https://github.com/microsoft/WinUI-Gallery/blob/820a8e971adbf88ee587b805a9c9d5bc29c01a73/WinUIGallery/ControlPages/RevealPage.xaml).

Button tilt follows native [PointerDown/UpThemeAnimation](https://github.com/microsoft/microsoft-ui-xaml/blob/3c5c9652c685051528bde38db3efd5f2770224c1/dxaml/xcp/dxaml/lib/ThemeAnimations.cpp) and [pointer keyframe mapping](https://github.com/microsoft/microsoft-ui-xaml/blob/3c5c9652c685051528bde38db3efd5f2770224c1/dxaml/xcp/core/animation/PointerAnimationUsingKeyFrames.cpp). The per-axis cubic angle limits, normalized press origin, 97% center scale, 999px perspective and 150ms hold plus 200ms easing are implemented with additive Web Animations; transform signs follow CSS coordinates. Pointer hit testing uses the pre-press bounds. Keyboard presses use centered scale, reduced motion suppresses tilt. Accent Reveal state and fallback colors use modern theme-specific AccentFillColor brushes.

CommandBar Reveal follows the SDK 26100 EllipsisButtonRevealStyle and CommandBarRevealStyle (Generic.xaml lines 22739 and 22841). The more-button content is centered and does not render a second ordinary hover layer. The surface retains its Background in both states and opens its overflow only if secondary/dynamically overflowed commands exist. The expanded normal-theme outline is transparent; high contrast has an explicit outline. Dragging outside the pressed surface starts the release animation; re-entering while still held starts a new press at the re-entry location. The physical hit region is retained until the pointer is released.
