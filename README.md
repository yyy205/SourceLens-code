<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/logo-dark.svg">
    <img src="assets/brand/logo.svg" alt="" width="76" height="76">
  </picture>
</p>
<h1 align="center">SourceLens</h1>
<p align="center">
  <strong>Read code. See clearly.</strong><br>
  A lightweight, offline-first Chrome extension that brings an editor-like reading experience to local source files.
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
  <a href="#quick-start">Quick Start</a> · <a href="#features">Features</a> · <a href="#keyboard-shortcuts">Shortcuts</a>
</p>

![A Vue component with template, TypeScript and Less highlighted in GitHub Dark](assets/screenshots/overview.png)

## Why SourceLens

SourceLens grew out of studying a full-stack project with local HTML notes. A link would open the right file in Chrome, but the code appeared as plain text. Switching to an editor often meant finding the same file and line again. With SourceLens, a note can open directly on the function it describes, without leaving Chrome.

## Quick Start

### Install from GitHub

SourceLens runs in Chrome 116 or later using Developer mode. It is not on the Chrome Web Store.

1. Open the [latest release](https://github.com/yyy205/SourceLens-code/releases/latest) and download **SourceLens-v1.0.0.zip** under **Assets**. GitHub's automatic **Source code (zip)** download requires a build.
2. Extract the ZIP into a permanent folder.
3. Open `chrome://extensions/`.
4. Enable **Developer mode**.
5. Click **Load unpacked**.
6. Select the extracted folder containing `manifest.json`. Keep this folder in place while the extension is installed.
7. In **SourceLens → Details**, turn on **Allow access to file URLs**.
8. Open a local source file such as `example.js` in Chrome. Look for the SourceLens toolbar and highlighted code.

[What's in v1.0.0](CHANGELOG.md)

### Build from source

You need Git, Chrome 116 or later, and [Node.js](https://nodejs.org/) with npm. The pinned version of Vite requires Node 20.19 or later in the 20.x series, or Node 22.12 or newer. These instructions were tested with Node 22.20.

```sh
git clone https://github.com/yyy205/SourceLens-code.git
cd SourceLens-code
npm ci
npm run build
```

1. Open `chrome://extensions/` in Chrome and enable **Developer mode**.
2. Click [**Load unpacked**](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world#load-unpacked) and select the generated **`dist/`** folder. Keep that folder in place.
3. Open **SourceLens → Details** and turn on **Allow access to file URLs**.
4. Drag the local [`tests/Example.vue`](tests/Example.vue) from your checkout into Chrome. Look for the SourceLens toolbar and highlighted template, script and style blocks.

If the tab was already open, reload it. The address must start with `file://`. Viewing a file on GitHub or a local HTTP server won't activate the reader.

## Features

### Read a file in context

SourceLens detects the language from the filename and highlights embedded code such as TypeScript and Less in Vue components. Click the language badge to override detection or switch to **Plain Text**. Indent guides show nesting. Wrap long lines without changing their numbers. The toolbar also offers full screen and a copy button that includes folded code and leaves out line numbers.

Open the palette to preview **Dark+** (default), **GitHub Dark**, **Tokyo Night**, **Catppuccin Mocha**, **GitHub Light** or **Solarized Light**. Choose **跟随系统** to switch between GitHub Dark and GitHub Light with the system. The reader controls are currently in Chinese.

![GitHub Light with the six themes and system option visible](assets/screenshots/themes.png)

### Find the right occurrence

Search the original text, even across syntax tokens. Combine case sensitivity, whole words and regular expressions. In this example, searching for `bookmark` with both case and whole-word matching skips the type `Bookmark` and the collection `bookmarks`.

![Tokyo Night showing the second of three exact matches for bookmark](assets/screenshots/search.png)

### Follow the structure

Use the arrows beside line numbers to fold individual blocks, or collapse and expand all from the toolbar. Click an ellipsis to reopen a block. Search, line jumps and line links reveal hidden targets automatically.

Click a bracket to find its partner in `()`, `[]` or `{}`. Double-click an identifier to highlight exact, case-sensitive occurrences, including names like `$curl`. Matching is textual and does not resolve variable scope.

![A Vue template, two functions and the style block folded while the computed property stays visible](assets/screenshots/folding.png)

## Usage

**Jump or link.** A line jump briefly highlights its destination. To keep a selection in the URL, click a line number, then Shift-click another to extend the range. Use the link button to copy the local URL. Wrapping doesn't change line numbers.

![The line-jump input and a selected range around the computed property in example.vue](assets/screenshots/navigation.png)

**Link from HTML notes.** Put a local HTML note next to a file named `example.vue` with at least 50 lines. Open the note from disk and follow either link.

```html
<a href="./example.vue#L30">Start at line 30</a>
<a href="./example.vue#L30-L50">Read lines 30–50</a>
```

Paths resolve relative to the note. If the file is in a sibling directory, use a path such as `../src/example.vue#L30`. A link carries no source code. The target file must exist at the resolved path on the device. For the shorter sample in this repo, try `Example.vue#L5-L7` from a note inside `tests/`.

## Keyboard Shortcuts

These shortcuts apply while the SourceLens reader is active.

| Action | Windows / Linux | macOS |
| --- | --- | --- |
| Search this file | Ctrl+F | ⌘F |
| Go to line | Ctrl+G | ⌘G |
| Next / previous match in search | Enter / Shift+Enter | Return / Shift+Return |
| Jump to the entered line | Enter | Return |
| Move through language or theme choices | ↑ / ↓ | ↑ / ↓ |
| Confirm a choice | Enter | Return |
| Dismiss the top panel or clear temporary highlights | Esc | Esc |

## Supported Languages

- **Registry** — Shiki 4.8.2 provides **261 language IDs**. SourceLens includes **244 IDs** backed by **270 grammar files**. The [release policy](THIRD_PARTY_NOTICES.md#release-selection) lists 17 languages omitted pending license review, including GLSL, Nginx and Terraform. Eligible files with an unavailable or incompatible grammar open as plain text. C++ still works without embedded GLSL highlighting.
- **Detection** — The [filename rules](src/languages.ts) map **402 suffixes** including aliases and compound names, plus **17 exact filenames** and patterns such as `.env.*`. A mapping alone does not make a page eligible. For example, rendered HTML and XML are excluded.
- **Browser coverage** — The [compatibility suite](tests/languages.test.mjs) verifies highlighting for **39 distinct language IDs by filename** in Chromium.

| Common uses | Examples |
| --- | --- |
| Web components | Vue, React JSX and TSX, Svelte, Astro |
| Scripts and styles | JavaScript (including `.cjs` and `.mjs`), TypeScript (including `.d.ts`), CSS, Less, SCSS |
| Applications | Python, Java, Go, Rust, C, C++, C#, PHP, Ruby, Swift, Kotlin, Dart |
| Configuration and tools | JSON, JSONC, YAML, TOML, SQL, GraphQL, Shell, PowerShell, Dockerfile |
| Documentation | Markdown, MDX, LaTeX |

## Architecture

The Manifest V3 content script runs on local file URLs. It checks the page shape and size **before** looking up grammars or splitting the source into rows.

```mermaid
flowchart TD
  A["Local file"] --> B{"Text in a plain pre element?"}
  B -->|No| C["Keep the original page"]
  B -->|Yes| D{"Within reader limits?"}
  D -->|No| C
  D -->|Full or light| E{"Check filename, MIME type and text"}
  E -->|No| C
  E -->|Yes| F["Load local grammars as needed"]
  F --> G["Shiki tokens or plain text fallback"]
  G --> H["Build DOM rows and analyze structure when enabled"]
  H --> I["Reader controls, search and navigation"]
```

| Module | Responsibility |
| --- | --- |
| [content](src/content.ts) · [budget](src/budget.ts) | Check the document, choose a reading mode, run Shiki and mount the reader |
| [languages](src/languages.ts) · [language picker](src/language-picker.ts) | Resolve filenames, load grammar dependencies and handle manual selection |
| [toolbar](src/toolbar.ts) · [themes](src/themes.ts) | Build controls, apply palettes and save the theme |
| [search](src/search.ts) · [worker](src/search.worker.ts) · [navigation](src/navigation.ts) | Find matches, highlight text ranges and handle line links |
| [structure](src/structure.ts) · [reading](src/reading.ts) | Infer folds and bracket pairs, handle reading highlights and reveal hidden lines |

## Performance

**Work avoided.** The reader loads bundled grammars on demand and reuses the highlighter and grammar cache within the page. Theme changes update CSS variables without retokenizing. A newer language choice invalidates pending work after loading and before rendering. Synchronous parsing already in progress cannot be interrupted.

**Work bounded.** Search runs in a cancellable Web Worker with a 1.5-second timeout. It skips empty matches and stops at the 5,001st nonempty match. The first 5,000 remain highlighted and navigable. A `+` indicates that the total is larger.

**Large files.** SourceLens selects the first mode that accommodates the file on all three measures. Lengths count UTF-16 code units.

| Mode | Max length | Max lines | Max line length | What you get |
| --- | ---: | ---: | ---: | --- |
| Full | 40,000 | 1,500 | 2,048 | All applicable reader features |
| Light | 80,000 | 12,000 | 8,192 | Highlighting, themes, search and navigation without structure analysis or identifier highlighting |
| Native | Beyond any light limit | — | — | Chrome's original text, native find and copy |

The native path skips Shiki and per-line DOM creation. Neither fallback truncates the source.

## Development

SourceLens uses strict TypeScript, Vite, native CSS and Shiki's JavaScript regex engine. After the [initial build](#build-from-source), use the following commands from the repository root.

```sh
npm run typecheck
npm run build
npx playwright install chromium
npm test
```

Install Chromium once per Playwright browser version. Tests load the existing `dist/`, so rebuild after changes. To try a new build in Chrome, click **Reload** on the extension card, then refresh the source tab.

| Path | Contents |
| --- | --- |
| [`src/`](src/) | Reader and search worker |
| [`public/`](public/) | Manifest, reader styles and extension icons |
| [`vite.config.ts`](vite.config.ts) | Content script build, language registry and local grammar assets |
| [`tests/`](tests/) | Browser tests, examples and the optional [performance benchmark](tests/performance.mjs) |
| [`assets/`](assets/) | Brand originals and product screenshots |
| `dist/` | Generated unpacked extension |

## Privacy

[Privacy policy](PRIVACY.md) · [简体中文](PRIVACY.zh-CN.md)

- **File access** allows the [content script](public/manifest.json) to inspect the current local page's filename and displayed text. It does not scan directories, open imported files or write to the source.
- **Offline reading** uses packaged themes and syntax grammars. The extension does not send source text, searches or local paths to a server.
- **Storage** is the only declared API permission. The extension saves the selected theme or system preference in `chrome.storage.local`.
- **Clipboard** writes happen when you click copy. A copied line link includes the full local file path. Check it before sharing.

## Limitations

Chrome must display the source as text. Downloads, rendered HTML notes, SVG, XML, PDFs and binary media stay outside the reader. SourceLens is read-only.

Folding uses token, delimiter and indentation heuristics. It targets JavaScript, TypeScript, JSX, TSX, Vue, CSS, Less, SCSS, JSON variants and Python. Some blocks may have no fold control. Large files may bypass these features entirely.

On slower devices or under heavy load, C++ highlighting can fall back to plain text.

## Acknowledgements

[Shiki](https://shiki.style/) and [vscode-textmate](https://github.com/shikijs/vscode-textmate) provide the syntax highlighting foundation. [Vite](https://vite.dev/) builds the extension, [TypeScript](https://www.typescriptlang.org/) checks the code and [Playwright](https://playwright.dev/) drives the browser tests.

Code Previewer was an early inspiration for the reading experience and visual design. This acknowledgement does not imply an affiliation.

## License

SourceLens’s own software is available under the [MIT License](LICENSE). Copyright (c) 2026 yyy205. Third-party code, grammars and themes retain their own terms. See [third-party notices](THIRD_PARTY_NOTICES.md). Keep the bundled license and notice files with the extension.
