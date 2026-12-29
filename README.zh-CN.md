<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/logo-dark.svg">
    <img src="assets/brand/logo.svg" alt="" width="76" height="76">
  </picture>
</p>
<h1 align="center">SourceLens</h1>
<p align="center">
  <strong>Read code. See clearly.</strong><br>
  一款轻量级、支持离线使用的 Chrome 扩展，为本地源码文件提供接近编辑器的阅读体验。
</p>
<p align="center">
  <img src="https://img.shields.io/badge/Chrome%20Extension-Manifest%20V3-402DDD?style=flat&amp;labelColor=0B1543" alt="Chrome Extension · Manifest V3">
  <img src="https://img.shields.io/badge/TypeScript-0B1543?style=flat" alt="TypeScript">
  <img src="https://img.shields.io/badge/Vite-402DDD?style=flat" alt="Vite">
  <img src="https://img.shields.io/badge/Shiki-0B1543?style=flat" alt="Shiki">
  <a href="https://github.com/yyy205/SourceLens-code/releases/latest"><img src="https://img.shields.io/github/v/release/yyy205/SourceLens-code?style=flat&amp;color=402DDD&amp;labelColor=0B1543" alt="GitHub Release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-402DDD?style=flat&amp;labelColor=0B1543" alt="MIT License"></a>
</p>
<p align="center">
  <a href="README.md">English</a> | <a href="README.zh-CN.md">简体中文</a>
  &nbsp; · &nbsp;
  <a href="#快速安装">快速安装</a> · <a href="#功能介绍">功能介绍</a> · <a href="#快捷键">快捷键</a>
</p>

![GitHub Dark 主题下的 Vue 单文件组件，包含模板、TypeScript 和 Less](assets/screenshots/overview.png)

## 为什么做 SourceLens

学习全栈项目时，我会把源码链接写进本地 HTML 笔记。点开链接，Chrome 能打开对应文件，却常常只显示一页纯文本。切到编辑器后，还得再找一次文件和行号。SourceLens 让笔记直接指向讲解中的那段代码，在浏览器里就能接着读。

## 快速安装

### 从 GitHub 安装

SourceLens 支持 Chrome 116 及以上版本，目前通过开发者模式加载，尚未上架 Chrome 网上应用店。

1. 在[最新发行版](https://github.com/yyy205/SourceLens-code/releases/latest)的 **Assets** 下下载 **SourceLens-v1.0.0.zip**。请勿将 GitHub 自动生成的 **Source code (zip)** 当作安装包，该源码需要先构建。
2. 将 ZIP 解压到准备长期保留的目录。
3. 打开 `chrome://extensions/`。
4. 开启**开发者模式**。
5. 点击**加载已解压的扩展程序**。
6. 选择解压后包含 `manifest.json` 的目录。安装后请勿删除或移动该目录。
7. 进入 **SourceLens → 详情**，开启**允许访问文件网址**。
8. 用 Chrome 打开本地源码文件，例如 `example.js`，检查是否显示 SourceLens 工具栏和语法高亮。

[v1.0.0 更新日志](CHANGELOG.md)

### 从源码构建

准备好 Git、Chrome 116 或更高版本，以及带 npm 的 [Node.js](https://nodejs.org/)。锁文件中的 Vite 要求 Node 20.x 至少为 20.19，或使用 22.12 及以上版本。本次验证使用 Node 22.20。

```sh
git clone https://github.com/yyy205/SourceLens-code.git
cd SourceLens-code
npm ci
npm run build
```

1. 在 Chrome 地址栏打开 `chrome://extensions/`，开启**开发者模式**。
2. 点击[**加载已解压的扩展程序**](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world#load-unpacked)，选择构建生成的 **`dist/`** 目录。加载后请保留此目录。
3. 进入 **SourceLens → 详情**，开启**允许访问文件网址**。
4. 将本地仓库中的 [`tests/Example.vue`](tests/Example.vue) 拖入 Chrome。看到 SourceLens 工具栏，且模板、脚本和样式均有语法高亮，即可开始使用。

如果文件已经打开，请刷新标签页。地址应以 `file://` 开头，直接浏览 GitHub 文件页或本地 HTTP 服务不会触发阅读器。

## 功能介绍

### 阅读源码

SourceLens 根据文件名识别语言，可以同时高亮 Vue 组件里的模板、TypeScript 和 Less。点击语言标签可手动纠正识别结果，也可以选择 **Plain Text**。缩进辅助线显示嵌套层级，自动换行后行号仍对应原始逻辑行。工具栏支持全屏阅读和复制全部源码，复制内容包含已折叠的代码，不含行号。

点击调色板，悬停预览 **Dark+**（默认）、**GitHub Dark**、**Tokyo Night**、**Catppuccin Mocha**、**GitHub Light** 和 **Solarized Light**。选择**跟随系统**后，阅读器会在 GitHub Dark 和 GitHub Light 之间切换。当前阅读器界面为中文。

![GitHub Light 主题下的六套配色和跟随系统选项](assets/screenshots/themes.png)

### 查找准确的匹配项

搜索直接匹配原始源码，可以跨越不同的语法高亮片段。支持区分大小写、全字匹配和正则表达式。下图同时开启前两项后，搜索 `bookmark` 就能跳过类型名 `Bookmark` 和集合名 `bookmarks`。

![Tokyo Night 主题下精确搜索 bookmark，当前选中三处匹配中的第二处](assets/screenshots/search.png)

### 看清代码结构

点击行号旁的箭头折叠代码块，点击省略标识重新展开。工具栏可以全部折叠或展开。搜索、跳转到行和打开行链接时，阅读器会自动展开挡住目标的代码块。

点击括号可查看 `()`、`[]`、`{}` 的配对关系。双击标识符会高亮大小写完全一致的同名单词，也支持 `$curl` 这样的名称。匹配依据是文本，不区分变量作用域。

![折叠 Vue 模板、两个函数和样式区块，保留计算属性及原始行号](assets/screenshots/folding.png)

## 使用方法

**跳转与选区。** 输入行号并确认，目标行会短暂高亮。若要把位置保存在网址中，点击行号选中一行，再按住 Shift 点击另一行选中连续范围。点击链接按钮即可复制本地网址。自动换行不会改变行号。

![在 example.vue 中打开行号跳转面板，并选中计算属性所在的代码范围](assets/screenshots/navigation.png)

**从 HTML 笔记直接打开源码。** 假设笔记和一份至少有 50 行的 `example.vue` 位于同一目录，把下面的链接写进 HTML，再从本地打开笔记。

```html
<a href="./example.vue#L30">从第 30 行开始读</a>
<a href="./example.vue#L30-L50">阅读第 30 至 50 行</a>
```

相对路径以笔记所在目录为基准。源码在上一级的 `src/` 目录时，可写成 `../src/example.vue#L30`。链接不包含源码，打开链接的设备上需要有对应文件。仓库自带的示例较短，可以在 `tests/` 目录下的笔记中试用 `Example.vue#L5-L7`。

## 快捷键

以下快捷键在 SourceLens 阅读器中生效。

| 操作 | Windows / Linux | macOS |
| --- | --- | --- |
| 搜索当前文件 | Ctrl+F | ⌘F |
| 跳转到行 | Ctrl+G | ⌘G |
| 在搜索框中查找下一项 / 上一项 | Enter / Shift+Enter | Return / Shift+Return |
| 确认输入的行号 | Enter | Return |
| 在语言或主题面板中移动 | ↑ / ↓ | ↑ / ↓ |
| 确认选择 | Enter | Return |
| 关闭最上层面板或清除临时高亮 | Esc | Esc |

## 支持的语言

- **语法注册表** — Shiki 4.8.2 提供 **261 个语言标识**。SourceLens 实际打包 **244 个语言标识**和 **270 份语法文件**。[发行筛选说明](THIRD_PARTY_NOTICES.md#release-selection) 列出了因授权审查暂缓打包的 17 种语言，包括 GLSL、Nginx 和 Terraform。符合接管条件的文件在语法缺失或解析不兼容时回退到纯文本。C++ 仍可高亮，其中嵌入的 GLSL 片段不再单独着色。
- **自动识别** — [文件名规则](src/languages.ts) 包含 **402 个后缀映射**（含别名和复合后缀）、**17 个特殊文件名**以及 `.env.*` 等匹配规则。有映射也要通过页面检查，例如正常渲染的 HTML 和 XML 会被排除。
- **浏览器验证** — [语言兼容性测试](tests/languages.test.mjs) 已在 Chromium 中验证通过文件名识别的 **39 种语言**的高亮效果。

| 类别 | 常见示例 |
| --- | --- |
| 前端组件 | Vue、React JSX 与 TSX、Svelte、Astro |
| 脚本与样式 | JavaScript（含 `.cjs`、`.mjs`）、TypeScript（含 `.d.ts`）、CSS、Less、SCSS |
| 应用开发 | Python、Java、Go、Rust、C、C++、C#、PHP、Ruby、Swift、Kotlin、Dart |
| 配置与工具 | JSON、JSONC、YAML、TOML、SQL、GraphQL、Shell、PowerShell、Dockerfile |
| 文档 | Markdown、MDX、LaTeX |

## 项目架构

Manifest V3 内容脚本运行在本地文件页面。它先检查页面结构和源码规模，再识别语言、加载语法资源和创建代码行。

```mermaid
flowchart TD
  A["本地文件"] --> B{"页面含纯文本 pre 元素？"}
  B -->|否| C["保留浏览器原页面"]
  B -->|是| D{"未超出轻量模式上限？"}
  D -->|否| C
  D -->|完整或轻量| E{"检查文件名、MIME 类型和文本"}
  E -->|不适用| C
  E -->|适用| F["按需加载本地语法资源"]
  F --> G["Shiki 高亮或回退到纯文本"]
  G --> H["构建源码 DOM，按模式分析结构"]
  H --> I["工具栏、搜索与行号定位"]
```

| 模块 | 职责 |
| --- | --- |
| [content](src/content.ts) · [budget](src/budget.ts) | 检查页面、选择阅读模式、调用 Shiki 并挂载阅读器 |
| [languages](src/languages.ts) · [language-picker](src/language-picker.ts) | 识别文件名、加载语法依赖、处理手动选择 |
| [toolbar](src/toolbar.ts) · [themes](src/themes.ts) | 创建工具栏、应用配色、保存主题 |
| [search](src/search.ts) · [search.worker](src/search.worker.ts) · [navigation](src/navigation.ts) | 匹配源码、高亮文本范围、处理行链接 |
| [structure](src/structure.ts) · [reading](src/reading.ts) | 推断折叠范围与括号配对、处理阅读高亮和展开定位 |

## 性能与大文件保护

**减少重复计算。** 阅读器按需加载扩展自带的语法资源，在当前页面内复用高亮引擎和语法缓存。切换主题只更新 CSS 变量，无需重新分词。快速切换语言时，旧任务会在资源加载后和渲染前检查是否过期。已经开始的同步解析无法中途取消。

**限制搜索开销。** 搜索在可取消的 Web Worker 中运行，超时时间为 1.5 秒。搜索会跳过空匹配，遇到第 5,001 个非空匹配即停止扫描。前 5,000 项可高亮和循环定位，计数中的 `+` 表示仍有更多结果。

**按规模选择模式。** 从上到下选择同时满足三个上限的第一种模式。长度按 UTF-16 代码单元计算。

| 模式 | 总长度上限 | 行数上限 | 单行长度上限 | 阅读体验 |
| --- | ---: | ---: | ---: | --- |
| 完整 | 40,000 | 1,500 | 2,048 | 保留当前语言适用的全部功能 |
| 轻量 | 80,000 | 12,000 | 8,192 | 保留高亮、主题、搜索和定位，跳过结构分析及同名标识符高亮 |
| 浏览器原生 | 超出轻量模式任一上限 | — | — | 保留 Chrome 原文、原生查找与复制 |

原生模式会跳过 Shiki 和逐行 DOM 构建。两种降级模式均保留完整源码。

## 本地开发

项目使用严格模式 TypeScript、Vite、原生 CSS 和 Shiki 的 JavaScript 正则引擎。按[从源码构建](#从源码构建)克隆仓库并安装依赖后，在仓库根目录运行以下命令。

```sh
npm run typecheck
npm run build
npx playwright install chromium
npm test
```

Chromium 通常只需为每个 Playwright 浏览器版本安装一次。测试加载已有的 `dist/`，修改代码后请先重新构建。要在 Chrome 验证新构建，先在扩展管理页重新加载 SourceLens，再刷新源码标签页。

| 路径 | 内容 |
| --- | --- |
| [`src/`](src/) | 阅读器和搜索 Worker |
| [`public/`](public/) | Manifest、阅读器样式和扩展图标 |
| [`vite.config.ts`](vite.config.ts) | 内容脚本构建、语言注册表和本地语法资源生成 |
| [`tests/`](tests/) | 浏览器测试、示例和可选的[性能基准](tests/performance.mjs) |
| [`assets/`](assets/) | 品牌原稿和产品截图 |
| `dist/` | 构建生成的未打包扩展 |

## 隐私与权限

[隐私政策](PRIVACY.zh-CN.md) · [English](PRIVACY.md)

- **文件访问**让[内容脚本](public/manifest.json)可以检查当前本地页面的文件名和已显示的文本。扩展不会扫描目录、打开代码中导入的文件或写回源码。
- **离线阅读**使用随扩展打包的主题和语法资源。扩展不会向服务器发送源码、搜索内容或本地路径。
- **本地存储**使用唯一声明的 API 权限 `storage`，仅在 `chrome.storage.local` 中保存所选主题或跟随系统的偏好。
- **剪贴板**仅在点击复制时写入。行链接包含完整本地文件路径，分享前请先检查。

## 已知限制

Chrome 需要先将源码作为文本展示。直接下载的文件、正常渲染的 HTML 笔记、SVG、XML、PDF 和二进制媒体不会进入阅读器。SourceLens 只提供阅读功能，不能修改源码。

折叠采用基于语法片段、分隔符和缩进的启发式分析，主要适用于 JavaScript、TypeScript、JSX、TSX、Vue、CSS、Less、SCSS、JSON 系列和 Python。部分代码块可能没有折叠按钮，大型文件也可能跳过这些功能。

在低性能设备或高负载环境下，C++ 高亮可能回退到纯文本。

## 致谢

感谢 [Shiki](https://shiki.style/) 和 [vscode-textmate](https://github.com/shikijs/vscode-textmate) 提供语法高亮基础，感谢 [Vite](https://vite.dev/)、[TypeScript](https://www.typescriptlang.org/) 和 [Playwright](https://playwright.dev/) 为构建、类型检查和浏览器测试提供支持。

Code Previewer 为 SourceLens 早期的阅读体验和视觉设计提供了灵感。此处致谢不代表官方合作。

## 许可证

SourceLens 自有软件采用 [MIT 许可证](LICENSE)，版权归 yyy205（2026）所有。第三方代码、语法和主题保留各自的许可条款。请先查看[第三方许可声明](THIRD_PARTY_NOTICES.md)。分发扩展时请一并保留随包提供的许可证和声明。
