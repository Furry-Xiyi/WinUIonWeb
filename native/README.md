# FluentGPUI 原生控件库

在仓库根目录使用支持 Rust 2024 的近期稳定版工具链。GPUI 0.2.2 使用原生窗口，运行示例需要图形会话。Linux 需要 Vulkan 驱动、字体、X11 或 Wayland 环境及开发库（包括 libxkbcommon-dev 和 libxkbcommon-x11-dev）。显示中文需要中文字体。

```sh
cargo check --locked --all-targets
cargo test --locked --lib
cargo run --locked --example gallery
```

示例启动后，点“增加 10%”更新进度，切换深色模式应保留进度。点 XAML 中的“全部完成”后，进度应为 100%，增加按钮禁用。点“重置”后应回到 0%，重置按钮禁用。

## 从 Vue 迁移

| 原控件或资源 | Rust 入口 |
| --- | --- |
| 主题资源 | `Theme::LIGHT`、`Theme::DARK`，颜色为 0xRRGGBBAA |
| StackPanel、WrapPanel | `stack_panel(Orientation::Vertical, 12.)`、`wrap_panel(8.)` |
| Border、TextBlock | `theme.border()`、`theme.text_block("标题", TextStyle::Title)` |
| Button | `theme.button("save", "保存").style(ButtonStyle::Accent)` |
| ToggleSwitch | `theme.toggle_switch("dark", "深色模式", dark)` |
| ProgressBar | `theme.progress_bar(value, 0., 100.)` |

父视图持有状态，在 `cx.listener` 中修改后调用 `cx.notify()`。在同一作用域中给交互控件分配稳定且唯一的 ID。布局、尺寸、间距和滚动使用 GPUI 的样式方法。主题按值传递，可在局部子树中替换。参见 [gallery.rs](examples/gallery.rs)。

## XAML 子集

用 `Xaml::parse` 解析一次并保存到视图，在每次渲染时调用 `markup.render(scope, theme, dispatch)`。每个实例使用独立的 scope。Button 的 Click 名称由 dispatch 映射到 Rust 事件处理函数。参见 [sample.xaml](examples/sample.xaml)。

支持 StackPanel 的 Orientation、Spacing，TextBlock 的 Text，Button 的 Content 和 Click。两个叶节点也可直接写文本。其他控件和属性会返回解析错误。尚未迁移数据绑定、资源字典、复杂导航、弹层、媒体、宿主适配和其余 Vue 控件。当前交互示例以鼠标为主，键盘焦点和辅助功能仍需补充。

原 Vue 源码、npm 包及构建流程保持独立。
