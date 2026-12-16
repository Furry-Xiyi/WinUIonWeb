# Third-party notices

The `winuionweb` package is licensed under MIT License. See [LICENSE](LICENSE)
for the complete license text.

The following runtime packages are installed as separate npm dependencies or
peer dependencies. Their own license terms apply to those packages:

| Package | License | Role |
| --- | --- | --- |
| Vue | MIT | Peer dependency and component runtime |
| MathLive | MIT | RichEditBox math conversion |
| rtf.js | MIT | RichEditBox RTF support |

## Microsoft Fluent System Icons

Built-in control icons use a remapped WOFF2 subset of the MIT-licensed
[Microsoft Fluent System Icons](https://github.com/microsoft/fluentui-system-icons/tree/e4d15eae757a9b04c9b22186c0b1806f7a7134cc).
Copyright (c) Microsoft Corporation. All rights reserved.
See [FluentSystemIcons.LICENSE.txt](src/assets/Fonts/FluentSystemIcons.LICENSE.txt).

The package does not redistribute Windows system fonts such as Segoe Fluent
Icons or Segoe MDL2 Assets. Legacy XAML glyph values are compatibility aliases
for the open-source outlines. A host-provided font is optional and is subject
to its own license.

## Microsoft WinUI theme resources

The generated WinUI theme brush CSS is based on
[Microsoft UI XAML](https://github.com/microsoft/microsoft-ui-xaml/tree/0f90b61a0d0fb40f2ec60c4a4d12abe3f7c0fd01).
Copyright (c) Microsoft Corporation. See [WinUI.LICENSE.txt](docs/WinUI.LICENSE.txt) (MIT).

## WinUI Gallery windowing illustration

The Gallery catalog bundles Microsoft’s AppWindow illustration for the
Create Multiple Windows entry. Source: https://github.com/microsoft/WinUI-Gallery/blob/07ff476140efb9ed8de5e4778160b34d8bbf358f/WinUIGallery/Assets/ControlImages/AppWindow.png
Copyright (c) Microsoft Corporation. The reference MIT license is in
[WinUI Gallery LICENSE](docs/reference/WinUI-Gallery/Color/LICENSE).

## WinUI Gallery copy feedback motion

The copy feedback timing is adapted from Microsoft's [CopyButton.xaml](https://github.com/microsoft/WinUI-Gallery/blob/07ff476140efb9ed8de5e4778160b34d8bbf358f/WinUIGallery/Controls/CopyButton.xaml) (MIT). The portable Lottie uses bundled MIT Fluent copy/check outlines, not Segoe font assets. See [WinUI Gallery LICENSE](docs/reference/WinUI-Gallery/Color/LICENSE).

## WinUI Gallery LottieLogo1

The reusable LottieLogo1 animated visual is adapted from Microsoft's
[Gallery composition source](https://github.com/microsoft/WinUI-Gallery/blob/07ff476140efb9ed8de5e4778160b34d8bbf358f/WinUIGallery/Assets/AnimatedVisuals/LottieLogo1.cs).
Copyright (c) Microsoft Corporation. MIT license; see
[WinUI.LICENSE.txt](docs/WinUI.LICENSE.txt). Regenerate the portable data with
`node scripts/generate-gallery-lottie-logo.mjs /path/to/LottieLogo1.cs`.

## Microsoft WinUI interaction sounds

The eleven WAVs in `src/assets/Sounds` contain the original mono, 48 kHz,
16-bit PCM samples from [Microsoft UI XAML](https://github.com/microsoft/microsoft-ui-xaml/tree/ce0653ba2b8b2ec1094f2a3eef2f7c506ff13bda/dxaml/xcp/dxaml/sounds),
with RIFF/WAVE headers added for Web Audio. Copyright (c) Microsoft
Corporation. See [WinUI.LICENSE.txt](docs/WinUI.LICENSE.txt) (MIT).

## Mica For UWP

The wallpaper compositor's two blend stages reference [Mica For UWP](https://github.com/wherewhere/Mica-For-UWP). Copyright (c) 2021 wherewhere. See [MIT license](docs/MicaForUWP.LICENSE.txt).
