# WinUI on Web

[简体中文](https://github.com/Furry-Xiyi/WinUIonWeb#readme) · English

WinUI on Web is a Vue 3 component library that brings WinUI-style visuals and common interactions to the browser. Use the components directly, or build examples with the library’s theme resources and supported XAML syntax.

<img width="1920" height="1220" alt="image" src="https://github.com/user-attachments/assets/d027a48a-67a4-4573-a814-6b2224940ce4" />

[Live Gallery](https://furry-xiyi.github.io/WinUIonWeb-Gallery/) · [Gallery source](https://github.com/Furry-Xiyi/WinUIonWeb-Gallery) · [npm](https://www.npmjs.com/package/winuionweb)

## Installation and usage

In an existing Vue 3 project:

```sh
npm install winuionweb
```

This README describes the current source. If the npm release does not include a control or API you need, build and install a local `.tgz` using the instructions below.

Import the components you need in a Vue single-file component and load the library stylesheet:

```vue
<script setup>
import { Button, StackPanel, TextBlock } from 'winuionweb'
import 'winuionweb/style.css'
</script>

<template>
  <StackPanel Spacing="12">
    <TextBlock Text="Hello, WinUI on Web" />
    <Button>OK</Button>
  </StackPanel>
</template>
```

To register components globally, load the stylesheet in your entry point and call `app.use(WinUIOnWeb)` with the default plugin export from `winuionweb`.

## What is supported

- The library covers navigation, forms, lists, layout, and popups, alongside light and dark theme resources, icons, and common interaction animations. See the [public API reference](https://github.com/Furry-Xiyi/WinUIonWeb/blob/HEAD/docs/public-api.md).
- `winuionweb/runtime` implements a subset of XAML syntax, and `winuionweb/api` provides portable APIs. It is not WinUI or the Windows Runtime and does not run arbitrary WinUI XAML, C#, or WinRT calls.
- Browser features depend on browser support and user permissions. Native windows, system backdrops, and taskbar badges require the appropriate desktop host; see the [window adapter](https://github.com/Furry-Xiyi/WinUIonWeb/blob/HEAD/docs/multiple-window-host-adapter.md) and [backdrop adapter](https://github.com/Furry-Xiyi/WinUIonWeb/blob/HEAD/docs/system-backdrop-host-adapter.md).

Use `ElementSoundPlayer` to enable control sounds across your app. See [control interaction sound](https://github.com/Furry-Xiyi/WinUIonWeb/blob/master/docs/public-api.md#control-interaction-sound) for supported interactions and opt-out settings.

## Building locally

Node.js 24 is recommended. From the repository root:

```sh
npm ci
npm run build:lib
npm pack
```

`build:lib` generates JavaScript, CSS, and TypeScript declarations. `npm pack` creates an installable `.tgz`. The demo site is built and deployed separately by [WinUIonWeb-Gallery](https://github.com/Furry-Xiyi/WinUIonWeb-Gallery).

## License

This project is licensed under the [MIT License](https://github.com/Furry-Xiyi/WinUIonWeb/blob/HEAD/LICENSE). Third-party code and assets retain their own licenses and attributions; see the [third-party notices](https://github.com/Furry-Xiyi/WinUIonWeb/blob/HEAD/THIRD_PARTY_NOTICES.md). This is an independent project and is not affiliated with Microsoft.

## Windows text scaling

Add `<meta name="text-scale" content="scale">` to the host document head and leave the root font size to the browser. In supporting browsers, WinUI typography roles follow text scaling separately from control geometry and manual browser zoom. The library never inserts the tag automatically.
