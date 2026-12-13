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
