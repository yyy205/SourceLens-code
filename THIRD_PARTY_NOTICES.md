# SourceLens third-party notices

Audit date: 2026-12-29 · SourceLens 0.3.0 · npm lockfile v3

The [MIT license](LICENSE) covers SourceLens's own software. Third-party material keeps its original terms. This inventory documents a local build. **Do not redistribute the extension bundle until the open items below are resolved.** Publishing these notices does not grant missing rights.

## Materials included with the extension

Keep this index, `LICENSE` and all three files in `notices/` together with the software. The attached texts preserve public upstream copyright and attribution lines, including contact details supplied by their authors. Line endings and trailing whitespace may be normalized.

| File | Coverage |
| --- | --- |
| [JavaScript and collections](notices/runtime.txt) | Package names, versions, sources and full terms for the bundled modules, Shiki entry points, collection code and build helpers. Identical notices are grouped. |
| [Language grammars](notices/grammars.txt) | Per-file sources, conversion notes, supplementary grants, Apache notices and the full upstream tm-grammars NOTICE. |
| [Themes](notices/themes.txt) | Pinned origin of each of the six themes and all four applicable tm-themes NOTICE groups. |

### Open items before binary distribution

- **No express grant found.** The pinned sources for [DAX](https://github.com/huyza/dax-language/blob/7fd39aa84552617daa258189b2550dcdbd14149a/syntaxes/dax.grammer.json), [GLSL](https://github.com/polym0rph/GLSL.tmbundle/blob/6998d3bbd204e26746a5ca580cda4c650b9057b1/Syntaxes/GLSL.tmLanguage) and [Tcl](https://github.com/sleutho/tcl/blob/f18820ad14678bc033f0a35524820c90fe50f18b/syntaxes/tcl.tmLanguage) have no applicable license in the collection NOTICE or in the source files, adjacent files, package metadata or repository documentation checked. Do not assume MIT. Obtain permission or exclude or replace the affected resources before redistribution.
- **Attribution and scope.** [Dream Maker](https://github.com/gbasood/vscode-atomic-dreams/blob/22d2bf0325f65697ea542856280f66e9e098f4a2/syntaxes/dm.tmLanguage.json) is a port of [Atomic Dreams](https://github.com/PJB3005/atomic-dreams). The original MIT notice is included. Confirm rights to the port. Hurl declares MIT in its package metadata and Rel in its README. No separate copyright notices were found for those two files. The supplement identifies the credited authors and retains the standard terms without inventing ownership or dates.
- **Copyleft and source delivery.** Review the application of GPL to Ada, Gnuplot, nginx, Org, Racket and V, LGPL to AutoHotkey v2, and MPL to BIRD, HCL, Terraform and Rhai. V's repository flags earlier MIT files as an exception. Both texts are retained pending confirmation of file scope. The scripts do not provide a complete corresponding-source distribution. Resolve the applicable source, generator, modification notice and combination obligations before shipping. Links to pinned inputs alone are not a determination that those obligations are met.
- **File-level review.** The ten upstream `NOASSERTION` entries include actual terms. See the preserved texts for ApacheConf and Apex (BSD-style), AsciiDoc, CUE, Luau, Nim, PureScript and Sass (MIT-style or multiple notices), LLVM (Apache with LLVM exceptions and historical notices) and Wolfram (multiple terms). Confirm which portions apply. Check upstream exceptions and additional NOTICE files again when preparing a distribution.

These issues concern generated third-party resources. The grammar JSON files are produced during the build and are not committed as SourceLens code.

### Shiki resources

[Shiki 4.8.2's lockfile](https://github.com/shikijs/shiki/blob/v4.8.2/pnpm-lock.yaml) pins [tm-grammars 1.34.0](https://www.npmjs.com/package/tm-grammars/v/1.34.0) and [tm-themes 1.12.13](https://www.npmjs.com/package/tm-themes/v/1.12.13). Their archive integrity values were checked against that lockfile. The [collection's license statement](https://github.com/shikijs/textmate-grammars-themes#license) distinguishes its own MIT packaging code from the resources.

The build emits 287 grammar JSON files for 261 language IDs and their dependencies. All grammar rules matched the pinned collection. In 161 files only alias or embedded-language metadata differed. The source index lists these changes. The complete upstream NOTICE also mentions `elixir-heex.json`, which is not shipped.

| Original NOTICE label | Shipped grammar files |
| --- | ---: |
| MIT | 216 |
| Apache-2.0 | 24 |
| GPL-3.0 | 5 |
| GPL-2.0 | 1 |
| GNU (the attached text is LGPL v3) | 1 |
| MPL-2.0 | 4 |
| ISC | 4 |
| BSD-3-Clause | 2 |
| NOASSERTION | 10 |
| No matching NOTICE entry | 20 |

The 20 unmatched entries were checked separately. The supplement covers TextMate-style grants for ABAP, AppleScript, ERB, Logo, MIPS, PO and TOML, YAML's separate MIT file, MATLAB's BSD terms and Apache terms for Kusto, SPARQL and Turtle. Two in-tree wrappers (`ts-tags`, `tsx-tags`) match the collection's own files. The remaining six are discussed above. Additional NOTICE texts were found for ActionScript, KDL and Smithy.

All six embedded theme objects matched their collection files. The applicable notices are MIT from Microsoft (Dark+ and Solarized Light), Primer (GitHub Dark and GitHub Light), Enkia (Tokyo Night) and Catppuccin (Mocha). Other themes mentioned in the same notices are not included.

## Dependency inventory

The lockfile has 113 dependency entries excluding SourceLens. The 62 packages installed on Windows x64 matched their locked versions. Their primary license labels are 56 MIT, 2 ISC, 3 Apache-2.0 and 1 BSD-3-Clause. The other 51 entries are platform alternatives or optional dependencies. These counts do not classify the separate grammars, themes or dependencies bundled by build tools.

### Production dependency graph

Shiki is the direct application dependency. Of the 45 production packages, 22 had nonzero rendered modules in the Vite/Rollup content chunk before final minification. An instrumented build produced byte-identical JavaScript. This is a conservative inclusion test. Shiki also provides entry points and registry metadata, and @shikijs/langs supplies the separate JSON assets. The remaining packages were not observed as rendered modules. In particular, the Oniguruma WASM engine is not shipped.

| Package and project | Version | Package license | Build evidence |
| --- | --- | --- | --- |
| [@shikijs/core](https://github.com/shikijs/shiki) | 4.8.2 | MIT | Rendered module |
| [@shikijs/engine-javascript](https://github.com/shikijs/shiki) | 4.8.2 | MIT | Rendered module |
| [@shikijs/engine-oniguruma](https://github.com/shikijs/shiki) | 4.8.2 | MIT | Dependency only |
| [@shikijs/langs](https://github.com/shikijs/shiki) | 4.8.2 | MIT | Grammar resources |
| [@shikijs/primitive](https://github.com/shikijs/shiki) | 4.8.2 | MIT | Rendered module |
| [@shikijs/themes](https://github.com/shikijs/shiki) | 4.8.2 | MIT | Rendered module |
| [@shikijs/types](https://github.com/shikijs/shiki) | 4.8.2 | MIT | Rendered module |
| [@shikijs/vscode-textmate](https://github.com/shikijs/vscode-textmate) | 10.1.0 | MIT | Rendered module |
| [@types/hast](https://github.com/DefinitelyTyped/DefinitelyTyped) | 3.0.5 | MIT | Dependency only |
| [@types/mdast](https://github.com/DefinitelyTyped/DefinitelyTyped) | 4.0.4 | MIT | Dependency only |
| [@types/unist](https://github.com/DefinitelyTyped/DefinitelyTyped) | 3.0.3 | MIT | Dependency only |
| [@ungap/structured-clone](https://github.com/ungap/structured-clone) | 1.4.1 | ISC | Dependency only |
| [ccount](https://github.com/wooorm/ccount) | 2.0.1 | MIT | Rendered module |
| [character-entities-html4](https://github.com/wooorm/character-entities-html4) | 2.1.0 | MIT | Rendered module |
| [character-entities-legacy](https://github.com/wooorm/character-entities-legacy) | 3.0.0 | MIT | Rendered module |
| [comma-separated-tokens](https://github.com/wooorm/comma-separated-tokens) | 2.0.3 | MIT | Rendered module |
| [dequal](https://github.com/lukeed/dequal) | 2.0.3 | MIT | Dependency only |
| [devlop](https://github.com/wooorm/devlop) | 1.1.0 | MIT | Dependency only |
| [hast-util-to-html](https://github.com/syntax-tree/hast-util-to-html) | 9.0.7 | MIT | Rendered module |
| [hast-util-whitespace](https://github.com/syntax-tree/hast-util-whitespace) | 3.0.0 | MIT | Rendered module |
| [html-void-elements](https://github.com/wooorm/html-void-elements) | 3.0.0 | MIT | Rendered module |
| [mdast-util-to-hast](https://github.com/syntax-tree/mdast-util-to-hast) | 13.2.2 | MIT | Dependency only |
| [micromark-util-character](https://github.com/micromark/micromark/tree/main/packages/micromark-util-character) | 2.1.1 | MIT | Dependency only |
| [micromark-util-encode](https://github.com/micromark/micromark/tree/main/packages/micromark-util-encode) | 2.0.1 | MIT | Dependency only |
| [micromark-util-sanitize-uri](https://github.com/micromark/micromark/tree/main/packages/micromark-util-sanitize-uri) | 2.0.1 | MIT | Dependency only |
| [micromark-util-symbol](https://github.com/micromark/micromark/tree/main/packages/micromark-util-symbol) | 2.0.1 | MIT | Dependency only |
| [micromark-util-types](https://github.com/micromark/micromark/tree/main/packages/micromark-util-types) | 2.0.3 | MIT | Dependency only |
| [oniguruma-parser](https://github.com/slevithan/oniguruma-parser) | 0.12.2 | MIT | Rendered module |
| [oniguruma-to-es](https://github.com/slevithan/oniguruma-to-es) | 4.3.6 | MIT | Rendered module |
| [property-information](https://github.com/wooorm/property-information) | 7.2.0 | MIT | Rendered module |
| [regex](https://github.com/slevithan/regex) | 6.1.0 | MIT | Rendered module |
| [regex-recursion](https://github.com/slevithan/regex-recursion) | 6.0.2 | MIT | Rendered module |
| [regex-utilities](https://github.com/slevithan/regex-utilities) | 2.3.0 | MIT | Rendered module |
| [shiki](https://github.com/shikijs/shiki) | 4.8.2 | MIT | Entry points and registry |
| [space-separated-tokens](https://github.com/wooorm/space-separated-tokens) | 2.0.2 | MIT | Rendered module |
| [stringify-entities](https://github.com/wooorm/stringify-entities) | 4.0.5 | MIT | Rendered module |
| [trim-lines](https://github.com/wooorm/trim-lines) | 3.0.1 | MIT | Dependency only |
| [unist-util-is](https://github.com/syntax-tree/unist-util-is) | 6.0.1 | MIT | Dependency only |
| [unist-util-position](https://github.com/syntax-tree/unist-util-position) | 5.0.0 | MIT | Dependency only |
| [unist-util-stringify-position](https://github.com/syntax-tree/unist-util-stringify-position) | 4.0.0 | MIT | Dependency only |
| [unist-util-visit](https://github.com/syntax-tree/unist-util-visit) | 5.2.0 | MIT | Dependency only |
| [unist-util-visit-parents](https://github.com/syntax-tree/unist-util-visit-parents) | 6.1.0 | MIT | Dependency only |
| [vfile](https://github.com/vfile/vfile) | 6.0.3 | MIT | Dependency only |
| [vfile-message](https://github.com/vfile/vfile-message) | 4.0.4 | MIT | Dependency only |
| [zwitch](https://github.com/wooorm/zwitch) | 2.0.4 | MIT | Rendered module |

### Development and platform packages

Vite, TypeScript and Playwright are direct development dependencies. The toolchains and browser binaries are not part of the extension. The JavaScript attachment also retains Vite core and esbuild MIT terms for generated helpers, including the inline worker bootstrap. The table records upstream credits for the installed tool packages. For complete tool-specific terms, consult the named packages in the locked npm distribution.

| Package and project | Version | Package license | Copyright or credit |
| --- | --- | --- | --- |
| [@esbuild/win32-x64](https://github.com/evanw/esbuild) | 0.28.2 | MIT | Copyright (c) 2020 Evan Wallace |
| [@rollup/rollup-win32-x64-gnu](https://github.com/rollup/rollup) | 4.71.1 | MIT | Copyright (c) 2017 [these people](https://github.com/rollup/rollup/graphs/contributors) |
| [@rollup/rollup-win32-x64-msvc](https://github.com/rollup/rollup) | 4.71.1 | MIT | Copyright (c) 2017 [these people](https://github.com/rollup/rollup/graphs/contributors) |
| [@types/estree](https://github.com/DefinitelyTyped/DefinitelyTyped) | 1.0.11 | MIT | Copyright (c) Microsoft Corporation. |
| [esbuild](https://github.com/evanw/esbuild) | 0.28.2 | MIT | Copyright (c) 2020 Evan Wallace |
| [fdir](https://github.com/thecodrr/fdir) | 6.5.0 | MIT | Copyright 2023 Abdullah Atta |
| [nanoid](https://github.com/ai/nanoid) | 3.3.20 | MIT | Copyright 2017 Andrey Sitnik <andrey@sitnik.ru> |
| [picocolors](https://github.com/alexeyraspopov/picocolors) | 1.1.1 | ISC | Copyright (c) 2021-2024 Oleksii Raspopov, Kostiantyn Denysov, Anton Verinov |
| [picomatch](https://github.com/micromatch/picomatch) | 4.0.7 | MIT | Copyright (c) 2017-present, Jon Schlinkert. |
| [playwright](https://github.com/microsoft/playwright) | 1.56.1 | Apache-2.0 | Copyright (c) Microsoft Corporation |
| [playwright-core](https://github.com/microsoft/playwright) | 1.56.1 | Apache-2.0 | Copyright (c) Microsoft Corporation |
| [postcss](https://github.com/postcss/postcss) | 8.5.35 | MIT | Copyright 2013 Andrey Sitnik <andrey@sitnik.es> |
| [rollup](https://github.com/rollup/rollup) | 4.71.1 | MIT | Copyright (c) 2017 [these people](https://github.com/rollup/rollup/graphs/contributors) |
| [source-map-js](https://github.com/7rulnik/source-map-js) | 1.3.0 | BSD-3-Clause | Copyright (c) 2009-2011, Mozilla Foundation and contributors |
| [tinyglobby](https://github.com/SuperchupuDev/tinyglobby) | 0.2.17 | MIT | Copyright (c) 2024 Madeline Gurriarán |
| [typescript](https://github.com/microsoft/TypeScript) | 5.9.3 | Apache-2.0 | Copyright (c) Microsoft Corporation. All rights reserved. |
| [vite](https://github.com/vitejs/vite) | 7.3.8 | MIT | Copyright (c) 2019-present, VoidZero Inc. and Vite contributors |

The 51 non-installed entries comprise 25 additional @esbuild platform packages (0.28.2), 24 additional @rollup binaries (4.71.1) and two optional macOS [fsevents](https://github.com/fsevents/fsevents) packages (2.3.2 and 2.3.3, MIT, Copyright (C) 2010-2020 by Philipp Dunkel, Ben Noordhuis, Elan Shankar, Paul Miller). These were not built into SourceLens. The Windows esbuild binary uses the project's license file.

If distributing the development tools separately, inspect their own distribution notices, including Vite and Rollup's combined `LICENSE.md`, TypeScript's `LICENSE.txt` and `ThirdPartyNoticeText.txt`, and Playwright and playwright-core's `LICENSE`, `NOTICE` and `ThirdPartyNotices.txt`. Playwright's notices also credit Puppeteer. The license of a tool does not by itself describe every component packaged with that tool.

## Assets and attribution

The SourceLens mark and its size variants are project branding. The reader uses inline SVG controls and a system font stack. No third-party icon pack or font files were found. The product screenshots show the extension running on sample text. README badges reference Shields.io and are not extension assets. Code Previewer is credited as product and design inspiration. No dependency on it was found. This acknowledgement implies no endorsement, affiliation or ownership of third-party names or marks.

Recheck this inventory and the attached texts whenever the lockfile, grammar selection, themes or bundling settings change.
