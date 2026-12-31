# 公共 API

- `winuionweb`：Vue 控件、插件及公共 API。
- `winuionweb/api`：公共 API 汇总入口。
- `winuionweb/system`：剪贴板读写、可用格式、粘贴事件中的文件、剪贴板变化监听、文件和文件夹选取、文件保存及缩略图。不依赖 Vue。
- `winuionweb/windowing`：多窗口管理、TabView PWA 分离和拖放、标题栏宿主、系统材质、PWA 窗口主题、系统强调色及 UI 设置。
- `winuionweb/runtime`：兼容原入口，提供 XAML 绑定、模板、资源及运行时辅助。
- `winuionweb/system-accent-color`：兼容原独立系统强调色入口。

```ts
import {
  writeClipboardText,
  chooseFiles,
  saveFileContent,
} from 'winuionweb/system'
import { createMultipleWindowManager } from 'winuionweb/windowing'

const windows = createMultipleWindowManager()

// 在按钮点击等用户手势中调用浏览器受保护的操作。
async function openTextFiles() {
  return chooseFiles({ multiple: true, types: [
    { description: 'Text files', accept: { 'text/plain': ['.txt'] } },
  ] })
}

async function copyText(text: string) {
  await writeClipboardText(text)
}

async function saveText(content: string) {
  return saveFileContent({ suggestedName: 'note.txt' }, content, 'text/plain')
}
```

对应原生 API 的名称沿用 C# / WinRT 大小写：

- [Clipboard / DataPackage](https://learn.microsoft.com/windows/apps/develop/communication/copy-and-paste)：Clipboard.GetContent、Clipboard.SetContent、Clipboard.Clear、DataPackage.SetText、DataPackage.SetBitmap、DataPackageView.GetTextAsync 与 GetBitmapAsync。浏览器要求写入返回 Promise，读取在相应的异步方法调用时进行。
- [Windows App SDK 文件选取器](https://learn.microsoft.com/windows/apps/develop/files/using-file-folder-pickers)：FileOpenPicker.PickSingleFileAsync / PickMultipleFilesAsync、FileSavePicker.PickSaveFileAsync、FolderPicker.PickSingleFolderAsync。匹配的属性保留 SuggestedStartLocation、SettingsIdentifier、FileTypeFilter、FileTypeChoices、SuggestedFileName 和 DefaultFileExtension 的大小写。返回 Web 文件或句柄，不伪造 Windows 路径。没有原生 Web 保存选取器时用 Web 扩展 saveFileContent。

原生文件选择器存在时返回文件句柄；退回 HTML 文件输入时没有句柄。保存返回的 `downloaded` 表示请求了浏览器下载，不表示文件已写入磁盘。由浏览器拒绝的访问和原生选择器取消会向调用方抛出；HTML 文件输入取消返回空结果。

剪贴板访问仍取决于浏览器权限；变化监听不读取或轮询数据。网页不能管理 Windows 剪贴板历史、漫游或写入资源管理器格式的文件列表。系统材质等原生功能仍取决于宿主适配器是否提供能力。

Gallery 的页面、示例组件、导航目录、示例资源和应用状态不随 npm 包发布。


- [网页通知](https://notifications.spec.whatwg.org/)：`ShowAppNotificationAsync(notification, getRegistration)` 从点击手势调用，先检查权限，再让调用方的 Service Worker 发送通知。返回 `Shown`、`Denied`、`PermissionRequired` 或 `Unsupported`。图片呈现由浏览器决定，不提供原生 Windows 通知控件、自定义声音和进度条。
- [应用徽章](https://developer.chrome.com/docs/capabilities/web-apis/badging-api)：`BadgeNotificationManager.Current` 支持 `SetBadgeAsCount`、`ClearBadge`，另有 Web 扩展 `SetBadgeAsDot`，不支持 Windows 自定义符号。返回值表示 API 调用已完成，不保证系统图标显示；建议从已安装的 PWA 验证。

### Web/PWA notification actions / 网页通知操作

The standard [Notifications API](https://notifications.spec.whatwg.org/) exposes
native service-worker action buttons rather than arbitrarily embedded controls.
Check `GetWebNotificationFeatures().Actions` and `MaxActions` (the browser's
`Notification.maxActions`, capped at five to preserve the WinUI contract). The
feature is false when the secure notification API is unavailable or permission
is denied; `ShowAppNotificationAsync` itself still requests permission directly
from a user gesture when needed. Use only the supported number of simple
`{ Id, Text, Icon? }` actions with unique ASCII IDs (1–40 letters, digits, `_` or `-`; reserved object keys are rejected). The OS/browser can choose whether and how the
buttons and notification images are rendered; web input fields, selection
controls, context-menu placement, semantic button styles, custom audio and
progress bars are not standard Web Notifications capabilities.

```ts
import {
  GetWebNotificationFeatures, ShowAppNotificationAsync,
  SubscribeWebNotificationAction, TakeWebNotificationActionAsync,
} from 'winuionweb/system'

const unsubscribe = SubscribeWebNotificationAction(async () => {
  let result
  while ((result = await TakeWebNotificationActionAsync())) {
    // result.ActionId is the selected native notification action.
    // result.Inputs is empty for web notifications; optional Tag is preserved.
    console.log(result.ActionId)
  }
})
// Also call TakeWebNotificationActionAsync() on route mount to handle cold start.
async function notifyFromUserGesture(registration: ServiceWorkerRegistration) {
  if (!GetWebNotificationFeatures().Actions) return
  await ShowAppNotificationAsync({
    Title: 'Saved', Actions: [{ Id: 'open', Text: 'Open' }],
    LaunchUrl: location.href,
  }, async () => registration)
}
// Call unsubscribe() when the listening UI is disposed.
```

The application owns its worker; this package does not register/intercept a
service worker on its own. For the optional action-result bridge, a worker's
`notificationclick` handler validates `event.action` against the
`event.notification.data.WinUIActionIds` array and resolves `LaunchUrl` to an
allowed route in its own origin/scope. Store `{ ActionId, Inputs: {}, Tag? }` for
that route, focus/open the intended client, and notify that client with
`{ Type: 'WinUI.NotificationActionReady' }`. Respond to
`{ Type: 'WinUI.TakeNotificationAction', ClientUrl }` on the transferred
`MessagePort` with the oldest validated result for that client route (or null),
removing a result when it is taken. Validate the sender's origin/scope and do
not allow a notification to navigate or pass data outside the application.
The Gallery worker provides a bounded, expiring IndexedDB implementation; if a
host omits this optional protocol, the notification still works but the
take-result API returns null.

Android and iOS can offer richer **native application** notification controls
(Android `RemoteInput`/progress; iOS text reply and Notification Content
Extensions), but neither native APIs nor app extensions are exposed to an
ordinary webpage/PWA. The existing repositories ship Web/PWA and desktop
hosts, not Android/iOS-native wrappers. An application embedding WinUI on Web
in a native mobile wrapper can implement `NativeShellHost` and report its true
supported capabilities instead; merely installing the PWA does not enable
these native controls.
### Desktop Shell host adapter / 桌面 Shell 宿主

`winuionweb/system` exports `createShellApi`, `NativeShellHost`, and the
`BadgeNotificationGlyph` values. The same exports are available from
`winuionweb` and `winuionweb/api`. Pass a scoped adapter explicitly; the library
does not read Electron globals, import Electron, or load native binaries.

```ts
import { BadgeNotificationGlyph, createShellApi, type NativeShellHost } from 'winuionweb/system'

// The application supplies an adapter backed by its trusted desktop preload.
export async function updateShell(host: NativeShellHost) {
  const shell = createShellApi(host)
  const capabilities = await shell.GetCapabilitiesAsync()
  if (capabilities.Notifications) {
    await shell.ShowAppNotificationAsync({ Title: 'Saved', Body: 'Your changes are ready.' })
  }
  if (capabilities.BadgeGlyphs) {
    await shell.SetBadgeAsGlyph(BadgeNotificationGlyph.NewMessage)
  } else if (capabilities.Badges) {
    await shell.SetBadgeAsCount(1)
  }
  if (capabilities.JumpList) {
    await shell.SetJumpListAsync([{ Title: 'Home', Route: '#/home' }])
  }
}
```

- Notifications can advertise image, sound, progress and interactive survey
  support separately. Use `TakeNotificationSurveyAsync` and
  `SubscribeNotificationSurvey` for survey responses; dispose of the subscription
  on unmount. Unsupported native features are not simulated.
- Native notification capabilities are independently reported through
  `Actions`, `MaxActions`, `TextInput`, `SelectionInput`, `ContextMenu`,
  `Progress`, and `IndeterminateProgress`. Generic `Actions` and
  `Inputs` are separate from the legacy pair of survey fields. Use the
  `TakeNotificationActionAsync` and `SubscribeNotificationAction` result
  bridge to consume a selected action and its input ID/value pairs. Check the
  host's capabilities before building a payload; Windows supports the native
  text and selection fields, macOS supports a native reply field and buttons,
  and Linux support is detected for the active notification daemon. The
  browser does not acquire native mobile controls merely by being installed
  as a PWA. `Progress.Value` is a fraction from 0 to 1 or
  `'Indeterminate'` when explicitly supported by the host. Submitting a new
  notification with the same tag replaces the preview; it is not a WinRT
  data-binding progress update.

  ```ts
  const shell = createShellApi(host)
  const features = (await shell.GetCapabilitiesAsync()).NotificationFeatures
  if (features?.Actions && features.TextInput) {
    await shell.ShowAppNotificationAsync({
      Title: 'Reply',
      Inputs: [{ Id: 'comment', Type: 'Text', Placeholder: 'Write a comment' }],
      Actions: [{ Id: 'send', Text: 'Send', InputId: 'comment' }],
    })
  }
  const unsubscribe = shell.SubscribeNotificationAction(async () => {
    const result = await shell.TakeNotificationActionAsync()
    if (result?.ActionId === 'send') console.log(result.Inputs.comment)
  })
  // Dispose of the subscription once the receiving application view closes.
  ```
- Badge names and casing follow [Windows App SDK badge notifications](https://learn.microsoft.com/en-us/windows/apps/develop/notifications/badges).
  `None` and numeric zero clear a badge. A generic dot is separate, and is not a
  Windows status glyph. The Gallery's Windows adapter requires package identity
  to expose native numeric or glyph badges.
- `SetJumpListAsync([])` clears app tasks. This adapter sets app-defined tasks;
  it is not a full projection of WinRT `JumpList`. The native host validates
  each application-relative `Route` and the IPC sender. Do not expose raw IPC or
  shell commands to untrusted web content.
- Without a host, pass a service-worker registration callback to
  `ShowAppNotificationAsync` and call it directly from a user gesture. Browser
  badges still support count/dot/clear where available, but never native glyphs
  or JumpList. Existing browser-only exports remain unchanged.

## Control interaction sound

```ts
import { ElementSoundKind, ElementSoundPlayer, ElementSoundPlayerState } from 'winuionweb/api'

ElementSoundPlayer.State = ElementSoundPlayerState.On
button.addEventListener('click', () => {
  void ElementSoundPlayer.Play(ElementSoundKind.Invoke)
})
```

`Play` returns a promise indicating whether audio started; call it from a
trusted user gesture so browser autoplay policies allow it. Sound is opt-in
on the web. `SpatialAudioMode = ElementSpatialAudioMode.On` uses the Web
Audio HRTF panner, not the Windows spatial sound setting. Built-in cues follow control actions such as button invocation, keyboard focus, flyout opening and closing, and FlipView paging. Set `ElementSoundMode="Off"` or `ElementSoundMode="FocusOnly"` to override automatic cues for a control. For an explicit preview on a button, set its automatic mode to `Off` to avoid a duplicate cue.

### Automatic cue mapping

| Control family | Cues |
| --- | --- |
| Button and wrappers, links, AppBar actions, check/radio/toggle switches, ListBox activation, menu commands, NavigationView commands, Expander header, TabView add/close | Invoke on actual action. Keyboard focus also uses Focus. |
| ComboBox, Flyout/MenuFlyout, ContentDialog, CommandBar, DatePicker/TimePicker and CalendarDatePicker | Show/Hide on popup transitions. Explicit navigation pane or inline group expansion/collapse also uses Show/Hide; responsive changes are silent. When a button triggers the transition, the transition cue wins over Invoke. |
| FlipView, Frame and navigation back commands | MoveNext/MovePrevious on a user page change, and GoBack on back navigation. |
| Rating | Invoke for a committed pointer selection; Focus for a committed keyboard adjustment. |
| Editable fields, sliders, calendar grid, collection/table/tree navigation, pager/pivot/selector/breadcrumb headers, scroll controls | Focus from keyboard-visible control focus. Some template commands also inherit Invoke from Button. Editing, scrolling, tracking, drag, and intermediate selection are not given a synthetic click cue. |
| TeachingTip, InfoBar, TabView selection, generic Popup, shapes, layout, progress, media/ink/capture surfaces, generated template parts | No separate global pointer cue. Explicit buttons/flyouts within a control retain their normal cues. OS chrome/audio and content-specific effects are separate. |

The Web Audio implementation respects autoplay activation. On desktop/web,
`SpatialAudioMode.Auto` stays non-spatial, as in the WinUI repository's non-Xbox
path. Explicit `On` uses a positioned HRTF source. It is not an OS audio setting.

## DPI-aware layout rounding

`AppBarSeparator`, `ListView`, and `TableView` accept `UseLayoutRounding` (default: `True`).
The web implementation snaps the command-bar separator, list selection marker, and table grid lines to the device-pixel grid. It preserves layout sizes, grid tracks, pointer targets, and the existing animation transforms. Use `UseLayoutRounding="False"` in XAML or `:UseLayoutRounding="false"` in Vue to keep ordinary CSS rendering. This is not yet a general inherited property on every element.

### InkToolbar 钢笔 / Fountain pen

从 `winuionweb` 导入 `InkToolbarFountainPenButton` 并放入 `InkToolbar` 插槽即可启用。`ActiveTool="FountainPen"` 可默认选中钢笔；现有默认工具列表不变。
Import `InkToolbarFountainPenButton` from `winuionweb` and add it to the `InkToolbar` slot. Set `ActiveTool="FountainPen"` to select it initially. Existing default toolbars do not add it automatically.

## XAML-style declarations and registration

The main plugin registers public control tags and their structural property tags. A consumer's own Vue view can declare a `Page` or `UserControl` and use string XAML bindings/event names without importing each property marker. The runtime reads the declaring view's preserved Vue setup scope (not a `*Page` filename convention). With Vite's Vue plugin, use `features: { prodDevtools: true }` when compiling trusted XAML-style Vue templates so the setup scope is available in production. This applies to compiled views, not arbitrary uploaded XML; the Gallery Scratch Pad deliberately disallows executable bindings and handlers.

TableView also accepts declarative columns, including the official `tabular:` alias:

```xml
<tabular:TableView ItemsSource="{x:Bind Items, Mode=OneWay}" Height="280">
  <tabular:TableView.Columns>
    <tabular:TableViewTextColumn Header="Name" Binding="{Binding Name}" Width="180" />
    <tabular:TableViewTemplateColumn Header="Count" SortMemberPath="Count" Width="120">
      <tabular:TableViewTemplateColumn.CellTemplate>
        <DataTemplate><TextBlock Text="{x:Bind Count}" /></DataTemplate>
      </tabular:TableViewTemplateColumn.CellTemplate>
    </tabular:TableViewTemplateColumn>
  </tabular:TableView.Columns>
</tabular:TableView>
```

This uses the existing virtualized TableView and preserves its Vue object-column API. Text column bindings accept property paths; native WinRT converters/editing templates and unimplemented native APIs are not implied. See [Microsoft Learn TableView](https://learn.microsoft.com/windows/apps/develop/ui/controls/table-view).

### XAML templates and layout configuration (2026-12-29 audit)

- `Slider.HeaderTemplate` supports an inline `DataTemplate` or resource reference, using `Header` as its data item.
- `ToggleSwitch.HeaderTemplate`, `OnContentTemplate`, and `OffContentTemplate` are state-specific data templates. Header/on/off object property elements also work; existing string/default content remains unchanged.
- `ListView.IsMultiSelectCheckBoxEnabled="False"` hides the checkbox lane while preserving Multiple selection.
- `TextBox.HorizontalTextAlignment` aliases `TextAlignment` (the last assigned alignment wins); `TextReadingOrder` supports natural browser bidirectional text; `SelectionHighlightColorWhenNotFocused` sets the non-focused selection brush when the browser draws a selection.
- `ScrollBar.Scroll` is included in the XAML event name mapping.
- Community Toolkit-style `WrapPanel.HorizontalSpacing` / `VerticalSpacing` are physical-axis spacing options; `WrapLayout` uses its own wrapping layout in `ItemsRepeater` (not StackLayout), LayoutPanel and ItemsView.

The full metadata candidate audit and browser probe report are in the local audit artifacts. This is not a declaration of complete WinRT API parity.

### Shared FrameworkElement support and platform boundaries

The shared FrameworkElement layer applies explicit properties to the actual visual
root even when the individual control does not declare the property. Controls
that already own a specific layout/visual property retain their template behavior.

- Shared visual state: Visibility, Opacity, IsHitTestVisible, FlowDirection,
  IsEnabled, size/min/max, margin, padding, alignment.
- Presentation fallbacks: solid brushes, typography, corner/border properties,
  translation, scale, rotation, transform origin. The transforms compose with
  template animations rather than replacing them.
- Binding: Name and Tag, inherited DataContext, scoped RequestedTheme, language,
  access-key attribute, ARIA metadata and real focus target. Named property
  setters apply only where the underlying component does not expose its own API.
- Loaded/Unloaded/SizeChanged use control-owned events where available; otherwise
  they are dispatched by the shared visual lifecycle and an opt-in ResizeObserver.
- Native WinRT DependencyObject, AutomationPeer, arbitrary ControlTemplate and
  compositor APIs are not browser equivalents. Gallery's directly relevant
  pages describe platform support and limitations; no fake native success.

AppWindow.GetSupportedModesAsync uses the desktop host's actual capability list:
Windows supports all seven regular window modes; macOS and Linux X11 use
BrowserWindow for the supported subset, while Wayland omits forced-position modes.
AppWindowTitleBar's Windows non-client customization remains Windows-only.
Host capability and operating-system/window-manager behavior are distinct.

References: https://learn.microsoft.com/windows/windows-app-sdk/api/winrt/microsoft.ui.xaml.frameworkelement ;
https://www.electronjs.org/docs/latest/api/browser-window ;
https://www.electronjs.org/docs/latest/tutorial/custom-title-bar .

- Shared keyboard focus: XYFocusKeyboardNavigation supports Enabled, Disabled,
  and inherited Auto mode; arrow keys move to nearby real focusable controls.
  Native text entry and control-specific navigation keep their own arrow keys.
  TabFocusNavigation (and TabNavigation alias) supports Local and Cycle.
  Native Once, explicit XYFocus target properties and detailed WinRT candidate
  search strategies are not yet implemented. Gallery shows the supported scope
  and tests arrow navigation, tab cycling, and individual focus visual color/weight.

### Native system translation (desktop hosts)

- Clipboard file lists: the Electron 45 main-process host maps text/uri-list to
  native file-reference clipboard formats on Windows/macOS/Linux. Native file
  selection is owned by the system dialog; the Gallery renderer receives display
  names only, not arbitrary filesystem paths. Web/mobile uses browser paste.
- ClipboardContentOptions and Clipboard.SetContentWithOptions use the optional
  native Windows host, which calls Windows.ApplicationModel.DataTransfer.
  Clipboard.SetContentWithOptions. No normal copy fallback is performed if those
  options cannot be enforced. Windows system clipboard settings determine whether
  history or device sync is enabled.
- Windows clipboard change monitoring uses AddClipboardFormatListener and
  WM_CLIPBOARDUPDATE. Only an opt-in change event is emitted; content and format
  data are not polled. The listener is removed when the sample closes or navigates.
- Windows native Jump List translates to a macOS Dock menu for in-session app
  tasks. Linux DEB packaging defines three fixed desktop actions; it does not
  emulate a dynamic Windows Jump List, and the actions are not hard-coded into
  the movable AppImage target.

Official references:
- https://www.electronjs.org/docs/latest/api/clipboard-item
- https://www.electronjs.org/docs/latest/api/dock
- https://learn.microsoft.com/en-us/uwp/api/windows.applicationmodel.datatransfer.clipboard.setcontentwithoptions
- https://learn.microsoft.com/windows/win32/api/winuser/nf-winuser-addclipboardformatlistener

Native capability detection and Windows package smoke tests do not read or overwrite
the user's clipboard. Live Finder/Nautilus/Dolphin and cross-device sync require
real host validation; mock adapter tests do not establish those OS results.

### Shared directional focus, contrast, text scale and interaction sound

- `XYFocusLeft/Right/Up/Down` accept real named XAML elements (e.g. `{Binding ElementName=NextButton}`) or an element object in the same enabled focus scope. Candidates must be visible, enabled and keyboard-focusable. `XYFocus*NavigationStrategy` supports Auto, Projection, NavigationDirectionDistance and RectilinearDistance using actual rendered bounds. These are web geometric equivalents, not the native WinRT history/gamepad focus engine.
- `HighContrastAdjustment` accepts Auto/None/Application. Explicit Auto/None map to browser forced-colors behavior; Auto preserves zero opacity and restores non-zero explicit opacity in forced colors. Application uses inherited document behavior; OS contrast settings may differ on non-Windows hosts.
- `IsTextScaleFactorEnabled` controls the library's opt-in typography scale (`meta[name=text-scale]`); it does not disable browser zoom or OS accessibility tools.
- `ElementSoundMode` is shared and feeds the existing committed interaction sound pipeline, including nested controls and dynamic values. Default, FocusOnly and Off are honored where controls already implement sound cues. Native OS sound schemes are not impersonated.

### Rounded elevation strokes and shared input transfer

The input and button templates paint the actual theme gradient through a rounded stroke mask, using the original fixed-height gradient stops. CornerRadius is clockwise and independent of Thickness order. Focused TextBox retains the two-pixel accent band without expanding layout. Custom border brushes and disabled, hover and forced-colors states are preserved; input wrappers propagate their configured radii to their actual TextBox template part.

`CanDrag` and `AllowDrop` opt suitable non-collection controls into real HTML drag-and-drop. XAML handlers DragStarting, DragEnter, DragOver, DragLeave, Drop and DropCompleted use the corresponding event and a drag-specific Data/DataView (text, URI and HTML; File objects only on explicit drop). AcceptedOperation and RequestedOperation control the actual HTML transfer; WinRT storage item identities, asynchronous deferrals, touch initiation, and native shell-specific formats are not implemented. ListView/GridView/TreeView/TabView retain their established item drag pipelines. The clipboard is not involved. `AllowFocusOnInteraction=False` prevents ordinary mouse focus on non-editing controls without disabling clicks or keyboard focus; text inputs and sliders retain their native interaction. Touch focus and AllowFocusWhenDisabled depend on the control and platform.


### Default UI language and shared visual properties

- The desktop Gallery host passes preferred OS UI languages from Electron to the renderer. Plain web builds use browser language preferences (the browser cannot directly read OS language settings). The current shipped translations are English and Simplified Chinese; a supported preferred language is selected, otherwise English. Explicit app locale, application resource bundles, HTML page language, and a nested XAML `Language` override are respected. Standard commands retain explicitly authored labels and descriptions. Default text context menus and built-in navigation commands use the same resource pipeline.
- `Clip` supports WinUI's rectangular geometry in local DIP coordinates, including `<UIElement.Clip><RectangleGeometry Rect="10,5,65,30"/></UIElement.Clip>` and a direct object. Clip preserves layout and restricts browser hit testing.
- `RenderTransform` accepts TranslateTransform, RotateTransform, ScaleTransform, SkewTransform, MatrixTransform, CompositeTransform and TransformGroup through structural property elements or direct descriptors. `TransformMatrix` accepts 16 matrix values or M11–M44. Transform effects compose with template transforms; do not combine legacy RenderTransform with native composition properties. Native compositor handles and WinRT visual projection are not mirrored by these web equivalents.
- `HorizontalContentAlignment` and `VerticalContentAlignment` continue to use each control's own content presenter where implemented; CheckBox and RadioButton use explicit alignment of their content without repositioning the selection glyph. Controls without a content presenter do not acquire an artificial layout.
- `AllowFocusWhenDisabled=True` enables keyboard focus without enabling activation on Button, CheckBox, ToggleSwitch and AppBarButton. Native disabled input elements and inert disabled ancestor panels retain their platform behavior.


### Implicit transitions, gestures and scroll anchoring

`OpacityTransition`, `RotationTransition` use ScalarTransition; `ScaleTransition`, `TranslationTransition` use Vector3Transition. All four accept a descriptor object or XAML property elements, respect explicit TimeSpan Duration and browser reduced motion. Vector Components support X,Y,Z individually using registered CSS properties, with changes to unselected axes applied immediately. Existing control transition lists are preserved. WinRT Composition handle, native easing internals and hardware compositor behavior are not exposed. Three-dimensional translation on Popup remains template-dependent. See [Microsoft's implicit transitions documentation](https://learn.microsoft.com/en-us/windows/apps/develop/motion/implicit-transitions).

`IsTapEnabled`, `IsDoubleTapEnabled`, `IsRightTapEnabled`, `IsHoldingEnabled` control the origin of respective routed gestures, without disabling ordinary Button.Click or context gestures. Tapped, DoubleTapped, RightTapped and Holding support DOM bubbling to registered framework targets, Handled, pointer kind, relative position and start/completed/canceled hold states for primary touch/pen. OS touch recognizer timing, multitouch and pen hardware behavior remain browser dependent. See [Microsoft touch interactions](https://learn.microsoft.com/en-us/windows/apps/develop/input/touch-developer-guide).

`CanBeScrollAnchor` automatically registers and unregisters an element with the nearest ScrollView anchor provider. When registered content above it grows, the actual scroll offset compensates to retain the visible anchor position. Legacy ScrollViewer exposes browser overflow-anchor behavior; exact WinUI anchor-selection priority is not promised there. See [Microsoft RegisterAnchorCandidate](https://learn.microsoft.com/en-us/windows/windows-app-sdk/api/winrt/microsoft.ui.xaml.controls.scrollviewer.registeranchorcandidate).


### Shared context flyout, shadow and spatial transforms

- `ContextFlyout` accepts an existing controller with ShowAt/Hide or a structural property element containing a real MenuFlyout/Flyout. These open at the pointer or keyboard context request on the actual target; the structural popup is mounted independently of the single-child content slot, keeps the owner scope/locale, and is disposed with its owner. Controls with dedicated flyout/selection behavior retain their own logic.
- `Shadow` uses the existing ThemeShadow renderer on suitable DOM elements; actual ThemeShadow instance and structural declaration are supported, including depth changes and teardown. Native projected receivers and SVG/void element surfaces are not simulated.
- `Projection` accepts PlaneProjection and Matrix3DProjection, and `Transform3D` accepts CompositeTransform3D/PerspectiveTransform3D. The projection uses local/global offsets, normalized center, rotation and the browser perspective matrix. Perspective scene depth and offset apply to rendered descendants supported by CSS 3-D; CSS flattening can differ from native XAML across nested containers, and native compositor handles are not exposed. See [Microsoft 3-D effects](https://learn.microsoft.com/en-us/windows/apps/develop/platform/xaml/3-d-perspective-effects) and [UIElement.Transform3D](https://learn.microsoft.com/windows/windows-app-sdk/api/winrt/microsoft.ui.xaml.uielement.transform3d).


### Shared scoped resources and styles

Common XAML resource property elements establish a local dictionary of declarations, with inherited resources below the local keys. Primitive resources, supported brush resources, keyed/implicit Style declarations and nested scopes are reused rather than globally registered. A direct Resources object supports code-supplied values and Style descriptors. Explicit keyed Style references and object Setters/TargetType/BasedOn are resolved by the XAML normalizer, applying compatible setters before control setup and preserving explicit local properties. Built-in styles continue to use their original control templates. Resource declarations defer value evaluation until the owning resource scope is known. Arbitrary WinRT resource URI loading, complete programmatic ResourceDictionary API, and arbitrary native ControlTemplate/Style property element replacement are not claimed by this implementation.


ContentPresenter.ContentTransitions, Button.ContentTransitions, CheckBox.ContentTransitions and RadioButton.ContentTransitions accept ContentThemeTransition with HorizontalOffset and VerticalOffset (in DIP) through XAML property elements or descriptors. Content replacement animates incoming DOM content, keeps the container stationary, and honors reduced motion. Native outgoing compositor snapshots are not emulated; nested content mutations can also trigger the transition.


ListView, GridView and ListBox support SelectedValue and SelectedValuePath for nested dot-separated JavaScript item properties, two-way selection, and a writable SelectedValue/SelectedValuePath/DisplayMemberPath API. DisplayMemberPath supplies the default displayed member without replacing an explicit DataTemplate. ItemsControl supports DisplayMemberPath for plain data. A missing selected value clears single selection. ListView, GridView and ListBox support SingleSelectionFollowsFocus for keyboard arrow navigation (default true). False moves focus without selecting; Space or Enter confirms selection. For ListView and GridView the property is writable at runtime and applies only to single-selection mode. Literal SelectedIndex/SelectedItem/SelectedItems initialize the selection instead of locking user input; subsequent external property updates take precedence. Native CLR PropertyPath indexer, attached-member syntax and automatic WinRT collection-view currency are not emulated.


Window exposes Bounds and Visible and dispatches SizeChanged/VisibilityChanged using its actual owning document viewport and visibility events. Web visibility reports the browser document state, not arbitrary OS occlusion. PasswordBox accepts the deprecated IsPasswordRevealButtonEnabled; explicit PasswordRevealMode takes precedence in declarative markup, with writable alias mapping to Peek or Hidden. No passwords are read from the system or clipboard for validation.


AppBarButton and AppBarToggleButton support ClickMode Release/Press/Hover, including keyboard press and one command invocation per accepted input. ContentTemplate and ContentTemplateSelector render real data-driven icon/content within the existing Viewbox and ContentTransitions animate only that content. Default command-bar icon geometry and Reveal hit handling are retained.


ListView and GridView support Header, Footer, HeaderTemplate, FooterTemplate, HeaderTransitions and FooterTransitions together with writable JavaScript property access. Header and footer are non-item scroll content, preserve selection and group headers, accept structural XAML or data templates, and use the shared incoming ContentThemeTransition implementation. Native outgoing compositor snapshots and other unsupported transition types are not emulated.


ScrollViewer HorizontalSnapPointsType, VerticalSnapPointsType and both SnapPointsAlignment properties map to real browser compositor scroll snapping for a direct StackPanel in the corresponding orientation. Near/Center/Far map to start/center/end; Mandatory and Optional map to mandatory/proximity and Single modes use scroll-snap-stop: always. The browser controls proximity thresholds and inertia; mixed strictness uses the more restrictive CSS axis mode and arbitrary ISnapPointsInfo providers and ZoomSnapPointsType are not emulated. StackPanel AreScrollSnapPointsRegular, GetIrregularSnapPoints and GetRegularSnapPoints expose measured child layout positions (regular method returns {Interval,Offset} and rejects nonuniform spacing); geometry changes raise the corresponding snap-point event when handlers are attached.


ScrollViewer LeftHeader, TopHeader and TopLeftHeader accept structural UIElement content or writable JavaScript content. They reserve actual grid space: LeftHeader follows vertical scrolling only, TopHeader horizontal scrolling only and TopLeftHeader stays fixed; scrollbar positions follow the resulting viewport. The native API expects left/top-aligned scroll content; the browser translation is validated for that arrangement. Header tracks receive the content zoom; the corner is fixed.


RadioButtons HeaderTemplate and ItemTemplate accept actual structural XAML DataTemplate or resource references and writable JavaScript template properties. Data templates receive the original source item, and native radio group selection and inline RadioButton children are retained. Expander ContentTemplate, ContentTemplateSelector and ContentTransitions accept data, template selectors and incoming ContentThemeTransition; writable Content and existing inline content/expand-collapse are supported.


RichTextBlockOverflow MaxLines is applied during actual chained rich-text layout using measured browser line rectangles in addition to available height. Writable MaxLines and OverflowContentTarget trigger reflow; HasOverflowContent and IsTextTrimmed report the real remaining text and trimming state, and IsTextTrimmedChanged fires on change. TextTrimming behavior is inherited from the source; mixed inline geometry uses browser rectangle measurements rather than the native DirectWrite line engine.


FlipView SelectedValue, SelectedValuePath and DisplayMemberPath use the common collection member-path implementation. An unmatched explicit value clears selection; a valid new value restores it. UseTouchAnimationsForAllNavigation defaults to true; false preserves the touch/pen gesture transition but skips button, keyboard and programmatic navigation transitions. The touch path is verified with browser pointer-event fixtures, not a physical mobile device.

RefreshContainer supports data ContentTemplate, ContentTemplateSelector and ContentTransitions through the shared ContentPresenter; Content is writable and template changes reattach the touch refresh adapter to the new ScrollViewer. A changed selector template replaces only its visual subtree, while a retained template updates nested ScrollViewer content without remounting or resetting scroll. ContentThemeTransition animates incoming content; native outgoing compositor snapshots are not emulated. Touch refresh is tested with browser touch events, not physical devices.

BitmapImage CreateOptions (None or IgnoreImageCache, including enum value 8) and DownloadProgress use actual browser Fetch/ReadableStream for opt-in HTTP(S) image loading. IgnoreImageCache requests a reload, not a guarantee that a proxy/CDN contacts the origin. Intermediate percentages require a reliable unencoded Content-Length; otherwise only actual stream completion is reported. Opaque/non-CORS and non-HTTP sources keep standard browser image loading without fake numeric progress or a guaranteed cache bypass. The default image path is unchanged; streamed bytes are decoded from an object URL, stale loads are aborted, and object URLs are revoked on replacement/unmount.

Frame.CacheSize (default 10, writable) bounds the retained inactive Enabled pages; Page.NavigationCacheMode defaults Disabled, Enabled is evictable, Required is retained independently of the limit. A cached page is a retained Vue instance, deactivated through KeepAlive rather than represented by copied state; its DOM is removed from the active frame. Back/forward and new navigation reuse the cached page by page type, update Parameter and NavigationVersion, and restore the preceding history/cache on failed navigation. When the same cached page type is navigated to again, it uses the same instance without an outgoing duplicate. Native overrides OnNavigatedTo/OnNavigatingFrom and WinRT history serialization are not emulated; use Vue lifecycle/props plus Frame events. Cached pages with external subscriptions or teleported UI should handle Vue activation/deactivation.

Frame.Content, ContentTemplate and ContentTemplateSelector accept direct data or structural XAML; the template does not replace actual pages created by Frame.Navigate. Page.Content supports a directly assigned value or Page.Content element and runtime replacement. Page.TopAppBar and BottomAppBar accept actual CommandBar elements in dedicated top/bottom layout areas, and are writable/clearable. Browser layout reserves the closed command bar areas and the existing CommandBar handles overflow; the legacy UWP AppBar right-click global activation, sharing a single native AppBar instance between pages, and system touch-keyboard pinning are not emulated. Microsoft recommends CommandBar in modern apps.

RatingControl.ItemInfo accepts RatingItemFontInfo and RatingItemImageInfo (inline XAML, StaticResource, and createRatingItemFontInfo/createRatingItemImageInfo runtime models). Six item states use the native fallback chain: Unset, Disabled, PointerOver and Placeholder fall back to Glyph/Image; PointerOverPlaceholder falls back to Placeholder then base. The foreground retains fractional clipping and normal rating interaction; shared resource member changes update all ratings using that resource. Images support URI/BitmapImage declarations and render in the same item geometry. Default stars retain the bundled cross-platform icon font. FontFamily can override that font and availability depends on the platform.

ProgressBar exposes inherited RangeBase SmallChange (0.1) and LargeChange (1) as readable/writable XAML properties. They remain metadata for explicit application-controlled steps: a ProgressBar is not a Slider, and pointer or keyboard input never changes its Value automatically.

Pivot supports DisplayMemberPath for generated data headers and fallback content, nested member paths, and ItemTemplateSelector (application SelectTemplate callback or bound selector object/property element). HeaderTemplate and explicit item templates retain the original item context, and runtime changes use the actual generated PivotItem. PivotItem.ContentTransitions supports ContentThemeTransition incoming content through the shared transition engine. Inline PivotItem references are preserved while the owner tracks containers. The native recommendation and inherited property references are documented at https://learn.microsoft.com/windows/windows-app-sdk/api/winrt/microsoft.ui.xaml.controls.pivot .

Popup.SystemBackdrop accepts a structural DesktopAcrylicBackdrop or MicaBackdrop, resource references, and writable runtime descriptor or null. A dedicated non-interactive SystemBackdropElement sits behind the actual Popup.Child and uses the existing host capability/appearance policy; if no native surface adapter applies the material, it uses the theme-aware fallback rather than claiming native desktop composition. Popup.ChildTransitions supports ContentThemeTransition for incoming/replaced child content and PopupThemeTransition (FromHorizontalOffset/FromVerticalOffset) for opening pop-in motion; the browser uses the shared Flyout timing (83ms opacity, 333ms translation), cancels when closed and honors reduced motion. Exact native DWM compositor behavior is not claimed. See https://learn.microsoft.com/windows/windows-app-sdk/api/winrt/microsoft.ui.xaml.controls.primitives.popup.systembackdrop and https://learn.microsoft.com/windows/apps/develop/ui/controls/dialogs-and-flyouts/popup . 

CommandBar.ContentTemplate, ContentTemplateSelector, ContentTransitions support XAML property elements, resources and writable runtime values with actual shared content presenters. ContentThemeTransition observer remains attached if the semantic recipe has not changed even when a new VNode declaration is supplied, so a data-template swap animates reliably. LightDismissOverlayMode (Auto=0/On=1/Off=2) controls actual outside dimming only when the CommandBar light-dismiss surface is active; Auto follows desktop/web no-dim default. CommandBarOverflowPresenterStyle accepts a Style targeting CommandBarOverflowPresenter (including BasedOn and runtime descriptors): supported visual setters include Padding, Margin, Width/Height constraints, Background/Foreground, BorderBrush/Thickness, CornerRadius, FontSize/Family and FontWeight; it preserves real overflow commands and viewport clamping. Arbitrary native ControlTemplate/VisualState rewrites are not implemented. See https://learn.microsoft.com/windows/windows-app-sdk/api/winrt/microsoft.ui.xaml.controls.commandbar.commandbaroverflowpresenterstyle .

SwipeControl.ContentTransitions supports the shared ContentThemeTransition engine, including changing the transition recipe and content in the same update. Selector changes rebuild only the selected template subtree (nested panel slots get current data); swipe offsets and interaction host stay separate. InfoBarPanel and VariableSizedWrapGrid now use the common brush-resource and BackgroundTransition implementations with runtime-writable Background/BackgroundTransition. Decorative acrylic/gradient layers do not participate in actual tile/panel measurement. Border.ChildTransitions and layout ChildrenTransitions were already provided by the common framework layer (Entrance/Reposition); the source-text audit listing those as missing is a false positive.

ListView and GridView.GroupStyleSelector evaluate real application SelectGroupStyle/SelectGroupStyleCore callbacks with the source group and level 0 for the implemented single-level grouping model. A chosen GroupStyle supports HeaderTemplate, HeaderTemplateSelector, and HidesIfEmpty; data groups remain source items, while hidden empty groups are omitted from the displayed and semantic-zoom group lists. Static GroupStyle serves as fallback. XAML callback objects and runtime reassignment are supported. GroupStyle.Panel/multi-level native grouping and deprecated ContainerStyle/ContainerStyleSelector are not represented by this single-level adapter.

ComboBox.TextBoxStyle selects a real editable TextBox style (XAML, resource, runtime Style descriptor) and preserves the single-line editor, dropdown interaction and text submission. Supported editor setters include typography, text alignment, foreground/placeholder, MaxLength, read-only, character casing, selection brush, spell-check/text prediction and composite background/border/corner/height/padding; the dropdown affordance keeps at least 38px right padding. Noneditable ComboBox is unchanged. Arbitrary TextBox native ControlTemplate, independent inner width, multiline input and editing the dropdown chrome are intentionally not emulated. Direct Vue current text binding removes the old readonly computed write warning while retaining TextSubmitted and selection behavior. SwipeControl exported Content/ContentTemplate/ContentTemplateSelector accept unknown data rather than an undefined-only TypeScript type.

ItemsControl recognizes actual grouped CollectionViewSource.View metadata and renders group headers, item templates, and per-group GroupStyle.Panel (real ItemsPanelTemplate/StackPanel etc), HidesIfEmpty, GroupStyleSelector and runtime selection. The top-level ItemsPanel still arranges group containers; the group panel arranges that group's data items. CollectionGroups remains the underlying source metadata and the public Items view remains flattened. GridView now reads CollectionGroups.GroupItems instead of assuming the source group's property is literally Items, so CollectionViewSource.ItemsPath works for GridView as it already did for ListView. Single-level grouping is implemented; native nested group levels and WinRT ICollectionView contracts aren't manufactured.

ListView/GridView.DataFetchSize and IncrementalLoadingThreshold use viewport pages, IncrementalLoadingTrigger supports Edge (1, default) or None (0), and LoadMoreItemsAsync returns the actual source result. The JS data source must expose HasMoreItems and LoadMoreItemsAsync(requestedCount), mutate its own collection, and can emit CollectionChanged/VectorChanged or use a reactive array. The adapter estimates page item count from measured viewport/container density (minimum 1 request), has conservative browser defaults DataFetchSize=1 page, threshold=0 pages because Microsoft Learn does not document numeric defaults, coalesces simultaneous loads, stops on exhaustion/no progress/error, and does not invent additional items. Explicit LoadMoreItemsAsync can request data even with auto loading disabled. This implements real data virtualization/prefetch, not the native WinRT async operation/ItemsStackPanel recycler.

Pivot.ItemContainerStyle and ItemContainerStyleSelector provide real styles targeting PivotItem, using source data (or inline item property object) and the available realized container in SelectStyle/SelectStyleCore. Common PivotItem layout/brush/alignment/enablement setters apply to the actual item; inline local property values take precedence. An explicit container style wins over a selector. ItemContainerTransitions supports actual EntranceThemeTransition and RepositionThemeTransition via the shared panel engine, and ContentThemeTransition for changed hosted content. Existing Pivot navigation remains intact; no fake native recycling or outgoing snapshots are generated. Pivot group-style selection does not introduce extra grouped tabs; the native-oriented control presents a flat collection.

Flyout and CommandBarFlyout.SystemBackdrop support structural DesktopAcrylicBackdrop/MicaBackdrop, a resource reference and runtime descriptor or null. The actual presenter (both primary and overflow for CommandBarFlyout) renders a noninteractive SystemBackdropElement; the default acrylic layers are restored when cleared. Native desktop composition requires the host's actual surface adapter; unsupported hosts display a theme-aware fallback. OverlayInputPassThroughElement uses a browser hit-test cutout for the designated UI element while retaining the visual dim layer: standard light dismissal closes the popup and passes the genuine input to that element; other outside clicks are absorbed. The cutout tracks the element's viewport bounds only while open; exact native nonrectangular hit-test geometry is not emulated. Fragment-root component references use their public Element rather than a Vue text anchor. LightDismissOverlayMode accepts Auto/On/Off (0/1/2). CommandBarFlyout.AllowFocusOnInteraction=false retains focus on the opener. Flyout/CommandBarFlyout.ElementSoundMode uses the shared native-style Show/Hide audio policy; Off disables those cues without changing the independent opener's own sound policy. See https://learn.microsoft.com/windows/windows-app-sdk/api/winrt/microsoft.ui.xaml.controls.primitives.flyoutbase.systembackdrop and https://learn.microsoft.com/windows/apps/develop/ui/controls/dialogs-and-flyouts/flyouts .

ScrollViewer.HorizontalAnchorRatio and VerticalAnchorRatio accept writable normalized values 0–1 (default 0); RegisterAnchorCandidate/UnregisterAnchorCandidate and CanBeScrollAnchor track actual descendant elements. AnchorRequested exposes AnchorCandidates and a writable Anchor (ScrollViewer's native property name, unlike ScrollView.AnchorElement). A callback may override the anchor using a real descendant; CurrentAnchor reports the selected DOM element. Resize/mutation observers only run when anchoring is requested, disable automatic CSS anchoring for that viewer, and compensate real scroll offsets when content shifts; ratios 0 and 1 preserve the corresponding edge when already there. This uses browser layout geometry, not WinRT ArrangeOverride. BringIntoViewOnFocusChange=false retains this viewer's previous offsets while still allowing the element to receive focus. It is also forwarded as a ScrollViewer attached property by ListView, GridView, ListBox, TreeView, ComboBox, TextBox and RichEditBox; explicit navigation or ScrollIntoView can still scroll. See https://learn.microsoft.com/windows/windows-app-sdk/api/winrt/microsoft.ui.xaml.controls.iscrollanchorprovider and https://learn.microsoft.com/windows/windows-app-sdk/api/winrt/microsoft.ui.xaml.controls.scrollviewer.bringintoviewonfocuschange .

CollectionViewSource.View now has actual current-record currency, while remaining an iterable array view with existing group metadata. CurrentItem/CurrentPosition, before/after flags, MoveCurrentTo/Position/First/Last/Next/Previous and CurrentChanging/CurrentChanged listener methods preserve identity through insertions and allow cancellable explicit moves. `createCollectionViewSource(readProperty)` in `winuionweb/runtime` creates the same resource object for Vue code. ListView, GridView, ListBox, ComboBox and FlipView implement nullable IsSynchronizedWithCurrentItem: null (default) synchronizes a CollectionViewSource view or an application view exposing the real currency contract; true also enables a local currency for a plain selection source, and false leaves selection independent. Multiple/Extended/None selection modes do not force currency onto the selection set; single-item synchronization is implemented. Runtime switching and bidirectional selection updates do not relay fake native WinRT events. Native ICollectionView/IVector COM identity, arbitrary data virtualization and multi-selection currency behavior beyond single selection are not claimed. See https://learn.microsoft.com/windows/windows-app-sdk/api/winrt/microsoft.ui.xaml.controls.primitives.selector.issynchronizedwithcurrentitem .

ScrollViewer.ZoomSnapPoints is a real mutable numeric factor collection (XAML property element with `x:Double`, bound array or runtime Add/Append/InsertAt/SetAt/RemoveAt/Clear/GetAt/Count/Size). It starts empty. ZoomSnapPointsType None/Optional/Mandatory/OptionalSingle/MandatorySingle operates on the genuine final zoom factor for Ctrl+wheel and touchscreen pinch, preserving programmatic ChangeView/ZoomToFactor requests. Mandatory selects the nearest valid multiplicative factor; a discrete wheel step can leave a mandatory point even when the first tick would otherwise snap back. Single modes restrict snapping to the initial or adjacent factor. Optional uses a documented browser proximity policy of 7% multiplicative distance; the native DirectManipulation velocity-dependent threshold is not published and is not claimed to be identical. Numeric collection mutations take effect on the next interaction; out-of-range factors are not eligible. See https://learn.microsoft.com/windows/windows-app-sdk/api/winrt/microsoft.ui.xaml.controls.scrollviewer.zoomsnappointstype .

ScrollViewer.IsScrollInertiaEnabled and IsZoomInertiaEnabled remain writable XAML properties. The web platform does not expose per-element switches for native momentum. The controls do not cancel or synthesize inertia to implement those settings. Direct pinch zoom respects the focal point and stops at release. ViewChanging.IsInertial can only indicate post-contact touch scrolling. No wheel device classification is attempted.

ScrollViewer.IsZoomChainingEnabled is writable (default true) and available through the implicit zoomable collection viewers. A real direct touchscreen pinch applies its incremental factor to the inner viewer, then passes only the residual beyond its min/max factor to the actual containing zoom-enabled viewer. The parent has its own direct-manipulation start/completion and optional snap policy. Logical ancestry plus physical DOM containment prevents a popup from chaining to an unrelated viewer. Disabling the property prevents residual handoff; Ctrl+wheel zoom does not chain, as specified in the native chaining remarks. See https://learn.microsoft.com/windows/windows-app-sdk/api/winrt/microsoft.ui.xaml.controls.scrollviewer.iszoomchainingenabled .

RadioButton exposes inherited IsThreeState and the nullable IsChecked programmatic state. Explicit null raises Indeterminate and leaves the radio glyph unselected; activation always selects the radio and never cycles it off, as required by the native radio group interaction. Selecting a sibling clears a checked member without treating an indeterminate member as selected. The browser's native radio accessibility role remains a mutually exclusive binary selection; there is no native ARIA mixed-radio state. Use CheckBox for a user-operable three-state selection. See https://learn.microsoft.com/windows/apps/develop/ui/controls/radio-button and https://learn.microsoft.com/windows/windows-app-sdk/api/winrt/microsoft.ui.xaml.controls.primitives.togglebutton .

ScrollViewer.CanContentRenderOutsideBounds is not implemented as a fake overflow flag: browser scrollports necessarily clip their scrolled interactive content; rendering a clone outside the clip would not retain the original control. ReduceViewportForCoreInputViewOcclusions requires Windows CoreInputView occlusion regions, which the currently available browser/native host does not expose, so the browser's own viewport/keyboard adjustment is retained. CommandBarFlyout has no separate disabled browser surface; the inherited AllowFocusWhenDisabled cannot meaningfully apply to the flyout itself (the individual disabled command controls own their focus policy). These limitations are also documented on their respective Gallery pages.

### MediaTransportControls seek thumbnails

`ThumbnailRequested` is raised during a user seek with the nested `MediaPlayerElement.TransportControls` declaration. Use `SetThumbnailImage(Blob | URL string)` and optionally `GetDeferral().Complete()` for async image generation. The Web projection adds `PositionSeconds` (WinUI event args expose the image setter/deferral only). Stale requests, source changes, and completed scrubbing cannot display an old image; object URLs are revoked. Native WinRT `IInputStream` needs conversion to a browser Blob, and cross-origin/DRM-protected video can refuse frame capture; there is no fabricated preview.

### Item collection transition providers

ItemsRepeater and ItemsView accept ItemTransitionProvider via a bound object, StaticResource, nested XAML property element, or public setter. LinedFlowLayout uses the built-in provider by default; null opts out. ItemCollectionTransitionProvider.ShouldAnimateCore and StartTransitions are overridable; QueueTransition batches actual item transitions; Start returns progress and Complete raises TransitionCompleted once. DOM bounds use X/Y/Width/Height relative to the collection. The concrete LinedFlowLayoutItemCollectionTransitionProvider animates visible add/remove/move/arranged size changes with WAAPI and respects reduced motion. Plain scrolling/realization is not a collection mutation. The removed visual is an inert clipped DOM snapshot, not a reusable WinRT UIElement; video/canvas pixel content and native Composition animations are not guaranteed. Custom providers animate DOM Element (the Web projection) and must finish their own animations/deferrals; there is no fake native DirectComposition object. Explicit layout changes and LinedFlowLayout viewport-dependent arranged size changes are handled, not every browser reflow.

### ListViewBase collection interaction and container events

ListView and GridView expose writable ReorderMode (Disabled/Enabled) and IsSwipeEnabled, including XAML bindings and runtime setters. ReorderMode enables actual ungrouped internal reordering with mouse or touch, without making a reorder-only gesture an external drop. IsSwipeEnabled disables touch drag/reorder and cross-axis selected-item deselection when false, preserving mouse interaction and native scrolling. An explicit drag session takes priority over selection swipe.

ChoosingItemContainer and ChoosingGroupHeaderContainer select the DOM-backed WebCollectionContainer descriptor attached to the actual generated row/header. Set AutomationName, Background, Foreground or ClassName; for an item with IsContainerPrepared=true, Content (text or VNode) supplies the actual rendered content. A group header may provide Content directly. The chosen descriptor is returned unchanged to ContainerContentChanging and exposes the actual Element. Item events are raised for default/ItemsStackPanel/ItemsWrapGrid, not an explicitly different panel. ContainerContentChanging phase 0 occurs on the attached row; RegisterUpdateCallback(nextPhase?,handler) schedules actual later rendering frames, with stale or removed associations invalidated. Native SelectorItem/GroupItem construction, reuse/recycling pools, and WinRT deferred realization are not available in this DOM implementation; InRecycleQueue remains false. ShowsScrollingPlaceholders is intentionally not a fake toggle, as ListView/GridView render existing items directly rather than using a native phased realization queue. Corresponding Gallery pages explain this.

CommunityToolkit WrapPanel retains the older HorizontalSpacing and VerticalSpacing names as writable properties (mapped to physical horizontal/vertical gaps regardless of orientation), in addition to native-style ItemSpacing/LineSpacing. The Toolkit StretchChild and WinUI ItemsStretch property names share the same writable None/Last layout state. SettingsCard Header, Description, HeaderIcon, Content, ContentTemplate, ActionIcon, ActionIconToolTip, IsClickEnabled, ContentAlignment, IsActionIconVisible and IsEnabled; SettingsExpander Header, Description, HeaderIcon, Content, ItemsHeader, ItemsFooter and IsEnabled now have live public getters/setters through a Vue ref or XAML namescope. Assignments replace nested property content, and changes from a bound property source update the visible control again. See [SettingsCard](https://learn.microsoft.com/en-us/dotnet/communitytoolkit/windows/settingscontrols/settingscard), [SettingsExpander](https://learn.microsoft.com/en-us/dotnet/communitytoolkit/windows/settingscontrols/settingsexpander), and [WrapPanel](https://learn.microsoft.com/en-us/windows/apps/develop/ui/layout-panels).

### CommunityToolkit SwitchPresenter / Case

SwitchPresenter selects exactly one matching case (first match), otherwise a single default, otherwise no content. Declarative children and SwitchPresenter.SwitchCases/CaseCollection/Case.Content XAML property elements work. Value, TargetType, SwitchCases and Case.Value/Content/IsDefault are writable and respond to bindings; CurrentCase is the selected case, read-only. The default CaseCollection supports GetAt/SetAt, Add/Append/InsertAt, Remove/RemoveAt, Count and Clear; programmatic SwitchCase objects or descriptors render real content. Matching supports primitive target names (x:Int32, x:String, x:Boolean, etc.), JS constructors, actual enum mappings supplied as objects and identity for objects. Without native .NET metadata, arbitrary Type reflection/custom native conversion is not claimed; use a primitive or enum mapping. During the existing case transition the leaving visual is inert and aria-hidden, and reduced motion is honored. See the dedicated Gallery sample.

### Application focus visuals

`Application.Current.FocusVisualKind` accepts `FocusVisualKind.HighVisibility` (default), `FocusVisualKind.Reveal` or `FocusVisualKind.DottedLine` (also their names). This is the document-wide Web equivalent of the WinUI/UWP application setting, not a change to the host operating system. Reveal uses a noninteractive adorner with primary/secondary focus strokes, proportional glow and directional entry/pulse. Focus follows keyboard/gamepad moves, not ordinary mouse clicks. Explicit `UseSystemFocusVisuals="False"` opts a control out. `FocusVisualMargin`, `FocusVisualPrimaryThickness`, `FocusVisualSecondaryThickness`, `FocusVisualPrimaryBrush`, and `FocusVisualSecondaryBrush` use the shared framework settings. `Button.Focus("Keyboard")` requests keyboard focus explicitly. Forced colors preserve the control’s existing accessible focus indication; reduced motion removes the glow animation. Gallery’s Reveal Focus sample mirrors the WinUI 2 page. Web rendering is a CSS/DOM recreation, not native Windows composition. For explicit application-wide opt-in, use the exported `Application.Current.FocusVisualKind` setter in Vue/JavaScript.

For a single control, the Web extension `FocusVisualKind="Reveal"` (or the enum value) explicitly selects that control's focus visual. `HighVisibility` can restore the normal style for that control, and `Default` uses the application default. Unlike the native global Application setting, the Gallery Reveal Focus sample uses this control-level opt-in so unrelated controls retain normal focus visuals.


### Binding property elements and source update timing

* `TextBlock.Text` accepts literal text, `x:String` and the XAML object-element spelling `<Binding Path="Msg" Mode="OneWay"/>`. The latter uses the existing markup-extension resolver for string-valued binding options. Nested arbitrary Binding objects and object-valued Source options are not yet general-purpose.
* Explicit `Mode=OneTime` snapshots each supported target independently: TextBlock.Text, Button.Content, TextBox.Text/Header/Description, CheckBox.Content/IsChecked/IsThreeState/IsEnabled, RadioButton.Content/Header/IsChecked, ToggleSwitch.Header/OnContent/OffContent/IsOn, Slider.Value/Minimum/Maximum/SmallChange/LargeChange/StepFrequency/TickFrequency/Orientation/IsDirectionReversed/TickPlacement/SnapsTo/IsEnabled/IsThumbToolTipEnabled/Header/Width/Height/MinWidth/MinHeight/MaxWidth/MaxHeight, and NumberBox.Value/Text/Minimum/Maximum/SmallChange/LargeChange/Header/ValidationMode/IsWrapEnabled/AcceptsExpression/IsEnabled/SpinButtonPlacementMode. Runtime Binding re-evaluates when its DataContext instance changes, including when the next captured value equals the earlier value after a local edit. OneTime does not write control edits back to the source. For these migrated targets, omitted x:Bind mode defaults to OneTime except live internal control templates or an explicit inherited default. The lexical x:DefaultBindMode attribute supports OneTime, OneWay and TwoWay on ordinary control and nested markup scopes, with nearer overrides and explicit Mode taking precedence. TwoWay writes through control setters, including TextBox LostFocus unless overridden. Runtime Binding retains its own mode. Materialized DataTemplate item bindings and legacy consumers still have narrower behavior; do not assume complete compiled x:Bind or arbitrary item write-back. Other legacy consumers are not yet guaranteed to honor OneTime. See Microsoft [binding modes](https://learn.microsoft.com/en-us/windows/apps/develop/data-binding/data-binding-in-depth).
* `TextBox.Text` honors explicitly selected `PropertyChanged`, `LostFocus` and runtime Binding `Explicit`. `GetBindingExpression(TextBox.TextProperty)?.UpdateSource()` commits the current text; the web property identifier is the string `Text`, not a Windows DependencyProperty object. The library's legacy default trigger remains unchanged pending migration. This is not a general WinRT BindingExpression implementation.
* `Button.Foreground` and `Button.BorderBrush` accept SolidColorBrush property elements, including opacity and dynamic colors. A translucent `Button.Background` is painted on the ContentPresenter (not the transparent outer button). Other foreground brush types are not asserted.
* Official references: [x:Bind](https://learn.microsoft.com/en-us/windows/apps/develop/platform/xaml/x-bind-markup-extension), [Binding](https://learn.microsoft.com/en-us/windows/apps/develop/platform/xaml/binding-markup-extension), [Data binding in depth](https://learn.microsoft.com/en-us/windows/apps/develop/data-binding/data-binding-in-depth).

### TableView sorting and routed event fidelity

The [Microsoft Tabular control sorting contract](https://learn.microsoft.com/en-us/windows/apps/develop/ui/controls/table-view#sort-rows) is supported for header and programmatic sorts: Sorting receives the actual column and direction before mutation, Cancel retains the order and indicators, Sorted fires only on a successful change, and SortByColumn, ToggleSortDirection, ClearSort return whether sorting changed. Four native SortCycle values are supported (the default is a two-state cycle); column-based custom comparers are used before a member path. XAML-named columns retain their identity in sorting callbacks and expose their current read-only SortDirection. Setting a new ItemsSource resets the sort. TableViewSource supports chained multi-key Sort(path or selector, direction) and ClearSort, stable source identity, sorting before or within groups, and live-shaping opt-in. Source sorts bypass cancellable Sorting and raise Sorted with the matched primary column, or None for a computed selector; header sorting replaces source sorting. Native COM-specific interfaces remain unavailable on the web.

Named Button and TableView event callbacks now receive the same registered object as x:Name. Button IsEnabledChanged reports OldValue/NewValue for changes in its actual enabled state (including command CanExecute); native dependency-object inheritance across every control remains a separate compatibility task. For DOM-hosted layouts, explicit XAML pointer/key events expose routed sender/OriginalSource/OriginalEvent/Handled, GetCurrentPoint for pointer and wheel events, and capture-phase PreviewKeyDown/PreviewKeyUp. Browser wheel values derive from DOM delta, not Windows hardware notches. The original Vue DOM listener syntax is unchanged.

### ComboBox popup alignment

Both standard and editable ComboBox use the installed WinUI Gallery 3.1 faceplate-aligned selected-row behavior. Mouse and touch measure their actual item sizes and cap the popup before aligning the selected row to the control center; near viewport edges the scrollable viewport shrinks rather than shifting the selection away from the control. Touch uses larger rows and its minimum width when space allows, not a simulated infinite native carousel. The Microsoft C++ non-pannable layout uses selected-item alignment and the reference editable branch uses adjacent placement; the installed Gallery was independently measured with UI Automation and aligns the selected row in both examples. Editable pointer-over paints the same unfocused TextBox brush (one rounded stroke), and focused editing retains its accent band.

### Browser scrolling in ScrollViewer and ScrollView

Both viewports use native CSS overflow, pan-x pan-y and browser compositing. The engine decides scrolling, axis locking, momentum, elastic feedback and its appearance. A web page cannot enable an unavailable browser feature. The Windows desktop host requests Chromium's ElasticOverscroll and OverscrollEffectOnNonRootScrollers before creating windows. These switches do not guarantee a visible effect on every Chromium build.

At layout and scroll completion the control allows chaining where a parent can continue the motion. At a terminal boundary it uses CSS overscroll-behavior contain to keep the local browser effect available. ScrollView Always and Never and ScrollViewer chain settings still govern propagation. RefreshContainer owns its pull interaction. Programmatic ScrollTo, ZoomTo, scrollbars, anchored layout, keyboard input, Ctrl+wheel and pinch zoom are separate control operations. Explicit constant-velocity AddScrollVelocity commands with a zero decay vector are supported. There is no browser API to inject arbitrary inertial velocities, so other AddScrollVelocity and AddZoomVelocity requests return -1.

### Installed PWA startup splash

The WinUIOnWeb Vue plugin automatically presents a startup splash when a PWA is
running in installed standalone, window-controls-overlay, or minimal-ui mode
(including iOS Home Screen apps). Normal browser tabs, browser fullscreen (F11),
and native desktop custom-scheme hosts do not render this web splash. The
background follows the system color scheme independently of the application theme.
The app icon defaults to the document apple-touch-icon or favicon.

To display it before the JavaScript application loads, use the optional
first-paint Vite adapter as well. It emits a small blocking startup script and
stylesheet as separate files in the build, so no inline-script CSP exception is
required. Supply your own PWA manifest and app icon as usual.

~~~ts
// vite.config.ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { winUIStartupSplash } from 'winuionweb/startup-splash-plugin'
export default defineConfig({ plugins: [vue(), winUIStartupSplash()] })
~~~

A router that uses lazy components or Suspense should use
  app.use(WinUIOnWeb, { startupSplash: { manualReady: true } })
and call completePwaStartupSplash() (exported from winuionweb) after its first route is
committed, rather than immediately after calling mount. For explicitly chosen
icons and accessible labels, pass the same { icon, label } options to the
Vite adapter and startupSplash option. To opt out altogether, omit the Vite
adapter and set startupSplash: false. Native desktop first-paint covers remain
the responsibility of the relevant packaging host.

## XAML localization (`x:Uid`)

WinUI on Web supports the WinUI `.resw` `Uid.Property` resource convention on XAML control trees normalized by `Page` and WinUI's XAML containers/templates. For example:

```xml
<TextBlock x:Uid="Greeting" Text="Default greeting" />
<Button x:Uid="Submit" Content="Submit" />
```

```xml
<data name="Greeting.Text" xml:space="preserve"><value>Hello!</value></data>
<data name="Submit.Content" xml:space="preserve"><value>Send</value></data>
<data name="Submit.[using:Microsoft.UI.Xaml.Automation]AutomationProperties.Name" xml:space="preserve"><value>Send form</value></data>
```

Pass each language's resource dictionary (`name` → `value`) to `createI18n(locale, resources)` and provide it to `app.use(WinUIOnWeb, { i18n })`. The core looks up the localized properties, overrides corresponding markup attributes (as in native WinUI), falls back to the English resource if present, then leaves markup defaults intact for missing entries. Empty translations are valid. Bare resource IDs remain available to `i18n.t()` and do not set properties through `x:Uid`. The legacy `x:String` collection convention is unchanged. A `Language` or `lang` scope selects that language, inheriting the resource bundle; app-level language changes may recreate the I18n provider or reload the app. Localized values are literal text, not executable XAML expressions.

Supported values are declared presentation properties (including Text, Content, Header, Title, Description, PlaceholderText, Label, dialog button text, selected layout/typography properties) and supported textual AutomationProperties attached names. Attached property identifiers can use either WinUI namespace (`Microsoft.UI.Xaml.Automation`) or the UWP namespace (`Windows.UI.Xaml.Automation`). Unknown properties are ignored rather than causing a native XAML loader exception. Unlike native WinUI, no arbitrary property assignment, event handlers, navigation destinations, resource references, or control identity may be provided via translation dictionaries. Complex property-element content or arbitrary Vue named slots are not automatically replaced; prefer the corresponding XAML attribute when localizing. Plain HTML elements, standalone raw Vue components outside the normalized XAML control tree, resources directly interpreted by application code and dynamic formatted strings should use `i18n.t()` or `useI18n()`.

Reference: [Microsoft Learn: Localize strings in your UI and app package manifest](https://learn.microsoft.com/windows/apps/windows-app-sdk/mrtcore/localize-strings), [x:Uid directive](https://learn.microsoft.com/windows/apps/develop/platform/xaml/x-uid-directive).

### Built-in resource dictionaries and adding languages

The library's `src/components/Strings/<locale>/Resources.resw` is the source of truth; `npm run compile:resources` regenerates deterministic TypeScript maps and the locale registry, and `npm run verify:resources` checks the generated files, equal keys and replacement tokens. Use verified native WinUI resource identifiers for control-specific strings (for example `InfoBarCloseButtonTooltip`, `NumberBoxUpSpinButtonName`, `TeachingTipAlternateCloseButtonName`), and consistent `Text_Copy`-style identifiers for shared web/library strings. Do not translate a resource name or its `{token}` substitution marker. Native identifiers were checked against the official WinUI `controls/dev/<control>/Strings/en-us/Resources.resw` files; the localized values and formatting retain WinUI on Web's existing behavior.

`getSupportedLocales(extraResources?)` lists built-in and supplied languages. A host can supply another BCP-47 locale through `createI18n('fr-FR', {'fr-FR': {'Text_Copy': 'Copier'}})`; existing English resources provide fallback for missing entries. To contribute a complete built-in translation, add a full `Resources.resw` to a new locale directory and run the compiler. Legacy dotted library keys are resolved only at the `createI18n` resource boundary, so old `text.copy` host overrides and requests continue working; a canonical key takes precedence when both are supplied. Custom I18n providers should use the canonical identifiers. No legacy resource values are duplicated in the `.resw` files.

### Native application interaction surface

A web app that owns its WinUI-style client area can opt in with `app.use(WinUIOnWeb, { nativeAppInteraction: true })`. This disables accidental browser page-text selection, browser fallback context menus, and cancelable browser zoom gestures within the application surface, without globally intercepting an embedding website. It includes WinUI's teleported popups, menus and dialogs. Explicit controls keep their own selection semantics (`TextBlock.IsTextSelectionEnabled`, `RichTextBlock.IsTextSelectionEnabled`, text editors, and native WinUI context flyouts); clipboard API calls and application-defined keyboard commands are unaffected. Ctrl+A selects the focused/selected text control rather than the entire app. Use `data-winui-text-selection="true"` for an intentional selectable raw text region (browser fallback context menu remains suppressed), or `data-winui-browser-interaction` to preserve ordinary browser editing and context menus in an embedded HTML region. Browser touch pinch can still be constrained by opted-in ancestors. The opt-in can suppress zoom gestures delivered to the content, but cannot disable browser chrome/menu zoom or override the user's OS DPI/accessibility scaling.
