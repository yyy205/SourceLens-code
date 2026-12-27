import { createHighlighterCoreSync } from 'shiki/core'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'
import darkPlus from 'shiki/themes/dark-plus.mjs'
import vue from 'shiki/langs/vue.mjs'
import js from 'shiki/langs/javascript.mjs'
import ts from 'shiki/langs/typescript.mjs'
import jsx from 'shiki/langs/jsx.mjs'
import tsx from 'shiki/langs/tsx.mjs'
import json from 'shiki/langs/json.mjs'
import css from 'shiki/langs/css.mjs'
import less from 'shiki/langs/less.mjs'

function render() {
  if (location.protocol !== 'file:') return
  const match = /\.(vue|js|ts|jsx|tsx|json|css|less)$/i.exec(location.pathname)
  if (!match || !/^(text\/(plain|javascript|css|typescript|jsx|tsx|less|x-less)|application\/(javascript|json|typescript|x-javascript))$/.test(document.contentType)) return

  // Chrome adds a formatting control to its native JSON viewer.
  const original = document.querySelector('body > pre:only-of-type')
  if (!original || original.childElementCount) return
  const source = original.textContent ?? ''
  const highlighter = createHighlighterCoreSync({
    engine: createJavaScriptRegexEngine(),
    themes: [darkPlus],
    langs: [js, ts, jsx, tsx, json, css, less, vue],
  })
  try {
    const { tokens, bg, fg } = highlighter.codeToTokens(source, {
      lang: match[1].toLowerCase(),
      theme: 'dark-plus',
    })
    const reader = document.createElement('pre')
    reader.dataset.sourcelensReader = ''
    if (fg) reader.style.color = fg
    tokens.forEach((line, index) => {
      if (index) reader.append('\n')
      for (const token of line) {
        const span = document.createElement('span')
        span.textContent = token.content
        if (token.color) span.style.color = token.color
        reader.append(span)
      }
    })
    if (reader.textContent !== source) return
    original.replaceWith(reader)
    if (bg) document.body.style.backgroundColor = bg
  } finally {
    highlighter.dispose()
  }
}

try {
  render()
} catch {
  console.warn('SourceLens could not highlight this file.')
}
