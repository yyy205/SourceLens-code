import { createToolbar } from './toolbar'
import { createHighlighterCoreSync } from 'shiki/core'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'
import { themes, themeIds, createPalette, readTheme, attachPicker } from './themes'
import vue from 'shiki/langs/vue.mjs'
import js from 'shiki/langs/javascript.mjs'
import ts from 'shiki/langs/typescript.mjs'
import jsx from 'shiki/langs/jsx.mjs'
import tsx from 'shiki/langs/tsx.mjs'
import json from 'shiki/langs/json.mjs'
import css from 'shiki/langs/css.mjs'
import less from 'shiki/langs/less.mjs'

async function render() {
  if (location.protocol !== 'file:') return
  const match = /\.(vue|js|ts|jsx|tsx|json|css|less)$/i.exec(location.pathname)
  if (!match || !/^(text\/(plain|javascript|css|typescript|jsx|tsx|less|x-less)|application\/(javascript|json|typescript|x-javascript))$/.test(document.contentType)) return

  // Chrome adds a formatting control to its native JSON viewer.
  const original = document.querySelector('body > pre:only-of-type')
  if (!original || original.childElementCount) return
  const source = original.textContent ?? ''
  const preference = readTheme()
  const highlighter = createHighlighterCoreSync({
    engine: createJavaScriptRegexEngine(),
    themes: themes.map(t => t.syntax),
    langs: [js, ts, jsx, tsx, json, css, less, vue],
  })
  try {
    const palette = createPalette()
    const tokens = highlighter.codeToTokensWithThemes(source, {
      lang: match[1].toLowerCase(),
      themes: themeIds,
    })
    const reader = document.createElement('pre')
    reader.dataset.sourcelensReader = ''
    reader.style.setProperty('--digits', String(tokens.length).length.toString())
    tokens.forEach((line, index) => {
      if (index) reader.append('\n')
      const row = document.createElement('span')
      row.className = 'sl-line'
      row.dataset.number = String(index + 1)
      const code = document.createElement('span')
      code.className = 'sl-code'
      for (const token of line) {
        const span = document.createElement('span')
        span.textContent = token.content
        span.style.color = palette.tokenColor(token.variants)
        code.append(span)
      }
      const indent = code.textContent.match(/^[ \t]+/)?.[0] ?? ''
      let columns = 0
      for (const char of indent) columns += char === '\t' ? 2 - columns % 2 : 1
      if (columns >= 2) code.style.setProperty('--indent', columns + 'ch')
      row.append(code)
      reader.append(row)
    })
    if (reader.textContent !== source) return

    const root = document.createElement('main')
    root.id = 'sourcelens'
    const filename = decodeURIComponent(location.pathname.split('/').pop()!)
    const toolbar = createToolbar(filename, match[1].toLowerCase(), tokens.length, source, root)
    root.append(toolbar, reader)
    attachPicker(toolbar.querySelector<HTMLButtonElement>('.sl-palette')!, root, await preference, palette.apply)
    document.body.replaceChildren(root)
  } finally {
    highlighter.dispose()
  }
}

render().catch(() => {
  console.warn('SourceLens could not highlight this file.')
})
