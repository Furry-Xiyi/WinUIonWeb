# FluentGPUI

原生 Rust / GPUI 控件库位于 [native](native/README.md)。在仓库根目录执行 `cargo run --example gallery` 启动桌面示例。下方保留 Vue 版文档。

# WinUI on Web

简体中文 · [English](https://github.com/Furry-Xiyi/WinUIonWeb/blob/master/README.en.md)

WinUI on Web 是一个 Vue 3 控件库，在浏览器中复现 WinUI 的外观与常见交互。可以直接使用控件，也可以使用主题资源和库所支持的 XAML 语法来编写示例。

[在线示例库](https://furry-xiyi.github.io/WinUIonWeb-Gallery/) · [示例库源码](https://github.com/Furry-Xiyi/WinUIonWeb-Gallery) · [npm](https://www.npmjs.com/package/winuionweb)

## 安装与使用

在已有的 Vue 3 项目中安装：

```sh
npm install winuionweb
```

本文档对应仓库源码。如果 npm 已发布版本还没有你要用的控件或 API，请按下文从源码打包并安装对应的 `.tgz`。

在 Vue 单文件组件里按需导入控件，并加载库的样式：

```vue
<script setup>
import { Button, StackPanel, TextBlock } from 'winuionweb'
import 'winuionweb/style.css'
</script>

<template>
  <StackPanel Spacing="12">
    <TextBlock Text="Hello, WinUI on Web" />
    <Button>确定</Button>
  </StackPanel>
</template>
```

如果需要全局注册控件，可以在入口加载样式，再用 `app.use(WinUIOnWeb)` 注册从 `winuionweb` 默认导出的插件。

## 支持范围

- 库包含导航、表单、列表、布局、弹出层等控件，以及明暗主题资源、图标和常见交互动画。具体支持项见 [公开 API](https://github.com/Furry-Xiyi/WinUIonWeb/blob/HEAD/docs/public-api.md)。
- `winuionweb/runtime` 提供部分 XAML 语法的运行时，`winuionweb/api` 提供可移植的 API。它不是 WinUI 或 Windows Runtime，不能直接运行任意 WinUI XAML、C# 或 WinRT 调用。
- 浏览器功能受浏览器和用户权限限制。原生窗口、系统背景、任务栏徽章等桌面能力需要相应的宿主适配；见[窗口适配](https://github.com/Furry-Xiyi/WinUIonWeb/blob/HEAD/docs/multiple-window-host-adapter.md)和[系统背景适配](https://github.com/Furry-Xiyi/WinUIonWeb/blob/HEAD/docs/system-backdrop-host-adapter.md)。

要在应用中启用控件操作音，可使用 `ElementSoundPlayer`。支持的交互与静音选项见[控件声音](https://github.com/Furry-Xiyi/WinUIonWeb/blob/master/docs/public-api.md#control-interaction-sound)。

## 本地构建

建议使用 Node.js 24。在本仓库根目录执行：

```sh
npm ci
npm run build:lib
npm pack
```

`build:lib` 生成 JavaScript、CSS 和 TypeScript 声明；`npm pack` 生成可在其他项目中安装的 `.tgz`。本仓库不部署示例站，示例站的构建和发布由 [WinUIonWeb-Gallery](https://github.com/Furry-Xiyi/WinUIonWeb-Gallery) 管理。

## 许可证

本项目采用 [MIT 许可证](https://github.com/Furry-Xiyi/WinUIonWeb/blob/HEAD/LICENSE)。第三方代码和素材保留各自的许可与署名，见[第三方声明](https://github.com/Furry-Xiyi/WinUIonWeb/blob/HEAD/THIRD_PARTY_NOTICES.md)。本项目与 Microsoft 无隶属关系。
