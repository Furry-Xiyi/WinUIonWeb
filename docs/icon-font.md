# 图标字体

Windows、macOS、Linux 和移动端统一使用随库提供的微软 Fluent System Icons；引入 `winuionweb/style.css` 即可。无需安装系统字体，也不请求外部 CDN。

`SymbolIcon` 保留现有枚举名，`FontIcon` 保留组件及示例仍在使用的 WinUI 字形码。早期的 `Segoe Fluent Icons` / `Segoe MDL2 Assets` 字体名在 `FontIcon` 中作为兼容别名。不是所有 Windows 专有字形都能在 Fluent 集合找到对应项；图标展厅列出官方目录，并在缺少可再分发字形时显示说明。`PathIcon`、`BitmapIcon`、`ImageIcon` 和已有矢量动画仍使用各自资源。

消费者仍可用 `FontIcon.FontFamily` 指定自定义字体，或通过 `loadWinUIIconFont()` 为自己的文档显式覆盖默认字形。请只使用有权分发的字体，不要随应用发布 Windows 系统字体。

## 维护内置字体

1. 从 [固定版本的 upstream fonts](https://github.com/microsoft/fluentui-system-icons/tree/e4d15eae757a9b04c9b22186c0b1806f7a7134cc/fonts) 下载 `FluentSystemIcons-Regular.ttf`、`FluentSystemIcons-Regular.json`、`FluentSystemIcons-Filled.ttf`、`FluentSystemIcons-Filled.json`，放在同一个临时目录。
2. 在开发工具环境中安装 `fonttools[woff]`，执行 `python scripts/build-fluent-icons.py <临时目录>`。仅重新生成字体需要 Python，构建和使用应用都不需要。
3. 检查 `scripts/fluent-icon-aliases.txt` 的字形别名，再运行 `npm run build` 和 `npm run build:lib`。

MIT 许可证及版权见 [第三方声明](../THIRD_PARTY_NOTICES.md)。

Iconography 页面参考 [WinUI Gallery 07ff476](https://github.com/microsoft/WinUI-Gallery/tree/07ff476140efb9ed8de5e4778160b34d8bbf358f/WinUIGallery/Samples/Iconography)。详情显示映射的 Fluent System Icons 名称。SVG 导出采用随项目分发的相同轮廓。

### 兼容图标的尺寸校准

scripts/fluent-icon-size-adjustments.json 只保存缩放比例，依据旧版 Segoe 字形与开源 Fluent 字形等字号时的最大可见边长比。只修正明显偏小的字形，最多放大 25%；保留字形中心、控件字号和字形占位宽度。构建字体和应用时都不需要读取或分发 Segoe 字体。

### Compatibility aliases

The Gallery catalog and generated JSON files live in the sibling WinUIonWebGallery checkout. For a different layout, give its Iconography sample directory as the optional second argument to the generator.

Aliases keep their original WinUI private-use codepoints. Use the Fluent upstream stem, optionally followed by :filled or :regular:mirror or :regular:rotate-90. Only use a transform when it preserves the icon meaning (for example, a right-half star or a vertical battery). Unmatched or explicitly rejected Windows-only icons in the 1,574-entry catalog remain unavailable instead of using guessed artwork or newly authored substitutes. No Windows font outlines are compiled or redistributed. Run scripts/check-fluent-icon-compatibility.py with the same Python interpreter to validate the result.

要核对实际 WOFF2 的码位表与 Gallery 目录，可运行 `python scripts/audit-fluent-codepoints.py --output Fluent-Codepoint-Audit.md`。结果将未核实对应的码位单独列出，并保留已映射字形的 Fluent 原名。

### Layered symbols and optical variants

Use `stem@20` or `stem@20:filled` only after verifying the upstream optical size. Reviewed candidates include [SymbolIconManager's MIT mapping](https://github.com/robloo/SymbolIconManager/blob/8bf48d1ce7f1dd5ff2e1ed48410a62e6cabeacce/Source/IconManager.IconSets/Mappings/SegoeFluent.json) (Copyright (c) 2021-2026 robloo); that table is a reference, not a substitute for comparing the shapes and directional variants. No third-party replacement font is bundled.

`scripts/fluent-icon-authored.json` contains original compatibility drawings (MIT), including ink fill fragments and their outlines. Layer partners share an advance, origin, scale, and SVG viewBox. The Gallery indexes SVG data by WinUI codepoint, not the upstream glyph name: the same Fluent name can be used at different sizes or origins. Never substitute a complete filled icon for an isolated color layer.

[JFLib's WinUI codepoints](https://github.com/JFLibrary/JFLib/blob/e5088232ff60e3c8a885b47c971ef9193f2657ca/tools/icons.txt) and [Fluent glyph choices](https://github.com/JFLibrary/JFLib/blob/e5088232ff60e3c8a885b47c971ef9193f2657ca/tools/icons_fluent.txt) are a second reference, matched by their semantic identifiers. We verify against Windows glyphs before adopting their choices (for example, use a plain magnifier for Zoom, but keep the individual checkbox dash and ink color layers).

### WinUI Hub reference

[WinUI Hub's Fluent System catalog](https://winuihub.com/icons/fluent-system/) uses the same pinned MIT Microsoft upstream (e4d15ea). Its [Segoe catalog](https://winuihub.com/icons/) is a code-point and appearance reference, not a font payload. Compatibility aliases are rebuilt from the Microsoft upstream fonts above; Hub grid font code points and Windows font outlines are not copied. The added aliases retain their existing WinUI codes, while all previous glyph data and metrics stay unchanged.

### Complete Fluent System collection

The Gallery Iconography page lists only the original 1,574 WinUI-compatible entries. The current licensed compatibility font renders 1,110 of these and 1,303 total compatibility code points including legacy aliases. The December 31 user review preserved 36 mappings and selected 49 exact upstream variants. The 464 unmatched or rejected WinUI code points and their seven legacy Symbol aliases are intentionally unassigned; the Gallery lists their code points with an unavailable indicator and no SVG rather than drawing replacements. Existing independently authored compatibility assets from before this review remain unchanged. GoToStart (U+E8FC and legacy U+E1E4) is the individually requested addition: its independently constructed 16-DIP geometry matches the Segoe Fluent monitor, inner panel and four circular marks. The per-code decisions are recorded in scripts/fluent-icon-reviewed-choices.json; the generator excludes the reviewed missing set from both automatic matching and legacy alias generation. Windows font files and contours are not incorporated. The separate, full Fluent System library assets retain all 3,043 names at the pinned upstream commit with the original size, locale, and style variants (Regular, Filled, Light, Color and Resizable). The two code-point spaces are not interchangeable.

- `winuionweb/fluent-system.css` adds the four original Microsoft WOFF2 fonts as local, lazily loaded CSS families.
- `winuionweb/fluent-system-catalog` exports the name-to-variants JSON. A variant is `[size, value, locale, resizableStyle]`. For a numeric value, render with `String.fromCodePoint(value)` and `FontFamily="Fluent System Icons Regular"` (or Filled, Light, Resizable). For a string value, look it up in `winuionweb/fluent-system-vectors` for the original SVG. Color and non-font variants are used as images, not inserted as raw HTML.
- Regenerate with `python scripts/build-fluent-system-catalog.py fluentui-system-icons-<commit>.tar.gz`, then run `python scripts/check-fluent-system-catalog.py`. The build never reads any installed Windows font. The core stylesheet remains lightweight and does not load the full collection until imported.

The [MIT distribution and upstream commit](https://winuihub.com/attribution/) match WinUI Hub's open Fluent reference. The Gallery does not copy WinUI Hub's interface, search model, or Segoe previews.
