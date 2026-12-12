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

Aliases keep their original WinUI private-use codepoints. Use the Fluent upstream stem, optionally followed by :filled or :regular:mirror or :regular:rotate-90. Only use a transform when it preserves the icon meaning (for example, a right-half star or a vertical battery). Unmatched Windows-only icons remain unavailable rather than reusing unrelated artwork. No Windows font outlines are compiled or redistributed. Run scripts/check-fluent-icon-compatibility.py with the same Python interpreter to validate the result.
