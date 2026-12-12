# WinUI on Web 🌐
是一个把 [WinUI](github.com/microsoft/microsoft-ui-xaml) 带到网页的项目，你可以使用我写的控件直接在网页上使用 **WinUI 控件**。
控件具有完整的动画与材质，还原度达到 **90%**
>以下是示例页面的展示

https://github.com/user-attachments/assets/55c94b52-5e76-4ddd-a217-339fe7f568ef

>以下是带有 MenuFlyOut 的控件演示

· DropDownButton

<img width="124" height="144" alt="QQ20260605-222204-HD" src="https://github.com/user-attachments/assets/f908af34-4eb3-4094-a21d-605d2e3daa97" />

· SplitButton

<img width="124" height="112" alt="QQ20260605-222353-HD" src="https://github.com/user-attachments/assets/9387a41a-fec0-4e62-8699-b8a56d8fa82a" />

>以下是 ComboBox 控件演示

<img width="150" height="176" alt="QQ20260605-221952-HD" src="https://github.com/user-attachments/assets/60c67ea1-1fdb-4888-8d48-48596339dbf5" />

>以下是 ToggleSwitch 控件演示

<img width="134" height="148" alt="QQ20260605-223530-HD" src="https://github.com/user-attachments/assets/f60b7a27-8725-4007-8c31-7d7e989116c3" />

## 更多控件正在开发中，敬请期待！
* 体验：https://furry-xiyi.github.io/WinUIonWeb-Gallery/
* 安装指令：npm install winuionweb
* 说明网址：https://www.npmjs.com/package/winuionweb 

## 本地开发

三个项目放在同一父目录下，各自独立：

- `WinUIonWeb/`：Vue 控件、XAML 运行时、主题，以及 `winuionweb` npm 包。
- `WinUIonWebGallery/`：Gallery 网页、示例和本地化，只从已打包的 npm tarball 安装控件。
- `WinUIonWebDesktop/`：Electron 桌面版，加载 Gallery 构建产物，桌面原生 API 仅通过预加载桥提供。

在包含这三个目录的父目录里执行：

~~~sh
npm --prefix WinUIonWeb ci
npm --prefix WinUIonWebGallery run pack:controls
npm --prefix WinUIonWebGallery ci
npm --prefix WinUIonWebGallery run dev
~~~

控件库与 Gallery 各自有独立的 Visual Studio 解决方案。安装 Visual Studio 的 Node.js 开发工作负载后，使用 `WinUIonWeb.slnx` 或 `WinUIonWebGallery.slnx`，不再需要以前的嵌套目录。桌面打包见桌面项目的 README。

### 声明

本项目是对 Microsoft [WinUI](github.com/microsoft/microsoft-ui-xaml) 的 Web 实现，旨在使用 Vue 在 Web 平台上复现 WinUI 的外观与交互体验。

本项目未直接使用 Microsoft WinUI 的任何源代码，所有代码均为独立实现。

本项目与 Microsoft 无任何关联，亦未获得 Microsoft 的认可或授权。

本项目使用MIT许可。
