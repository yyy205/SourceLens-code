# Changelog

## [1.0.0](https://github.com/yyy205/SourceLens-code/releases/tag/v1.0.0) — 2026-12-29

First stable release of SourceLens, a read-only Chrome extension for local source files.

### Reading and navigation

- Detect local files that Chrome displays as text using 402 file extension mappings, 17 exact filenames and additional filename patterns.
- Choose from 244 languages or switch to plain text. Shiki loads syntax grammars on demand from 270 bundled files, including embedded languages. Reading works offline.
- Choose one of six themes or follow the system color scheme. Read with line numbers, indentation guides, wrapping and fullscreen mode.
- Search with case, whole-word and regular expression options. Jump to a line or copy a link to a line range such as `#L10-L25`.
- Fold nested blocks in supported languages, match brackets and highlight identical identifiers.
- Limit search results and reduce processing for large files while preserving the complete source.

### Privacy and licensing

- Process source and searches locally. Only the theme preference is saved in extension storage. See the [privacy policy](PRIVACY.md).
- SourceLens code is [MIT licensed](LICENSE). The extension includes [third-party notices](THIRD_PARTY_NOTICES.md) for bundled code, grammars and themes.

### Known limitations

- Files downloaded directly by Chrome cannot be opened in the reader. Rendered HTML pages are left alone.
- Structure analysis uses heuristics. Some blocks may have no folding controls.
- Very large files or long lines can trigger lightweight mode or stay in Chrome's native viewer.
- C++ highlighting may fall back to plain text on slow or heavily loaded devices.
- The release excludes 17 upstream languages pending license or distribution review. See the [selection criteria and list](THIRD_PARTY_NOTICES.md#release-selection).
