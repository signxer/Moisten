<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="icon-dark.png"><img src="icon.png" width="88" alt="Moisten"></picture></p>

<h1 align="center">润物 Moisten</h1>

<p align="center">集中管理课程、学时目标和学习进度，支持多线程、断点续学和日志筛选。</p>

<p align="center"><a href="https://signxer.github.io/Moisten/">下载与安装</a> · <a href="https://github.com/signxer/Moisten/releases/latest">最新版本</a> · <a href="https://github.com/signxer/Moisten/releases">历史版本</a></p>

![Windows 工作台与运行日志](assets/qt-dark.png)

## 选择安装包

| 平台 | 文件名后缀 | 安装方式 |
| --- | --- | --- |
| macOS 26+，Apple 芯片 | `-native-macOS.dmg` | 打开安装盘，把 Moisten 拖到应用程序文件夹 |
| Windows 10 / 11，64 位 | `-Windows.zip` | 完整解压，双击目录中的 Moisten.exe |

Windows 改为目录版。只需解压一次，运行时请保留同级的 `_internal` 文件夹。旧单文件版用户请手动下载本次更新。

macOS 自 2.6 起仅提供 SwiftUI 原生版，`-native-macOS.zip` 用于应用内自动更新。从 Qt 版或 2.4.41 及更早的原生版升级时，请退出旧版并用 DMG 手动安装。Mac 应用使用临时签名，尚未通过 Apple 公证。首次使用内置浏览器时需要联网下载 Chromium。

下载页提供 GitHub 直连和第三方 gh-proxy 备用镜像。可使用每版 Release 附带的 `SHA256SUMS.txt` 验证文件。

## 两种停止依据

自动学习默认按平台学时停止。若平台更新延迟，可在 Windows 的「学习目标」或 Mac 的「学习设置」中选择「程序内部计数」。每完成整门课记一次，缺少课程学时会尝试联网核对。内部计数为本次估算，最终学时以平台为准。

![Windows 目标设置与收起后的图标栏](assets/goals-light.png)

## macOS SwiftUI

![原生工作台与底部日志，早期版本示例](assets/native-logs-dark.png)
