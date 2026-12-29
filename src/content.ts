import readerCss from '../public/reader.css?inline'
import { renderMode } from './budget'
import { analyze, type Structure } from './structure'
import { attachReading } from './reading'
import { attachNavigation } from './navigation'
import { createToolbar } from './toolbar'
import { createHighlighterCoreSync } from 'shiki/core'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'
import { themes, themeIds, createPalette, readTheme, attachPicker } from './themes'
import { eligible, identify, grammarsFor } from './languages'
import { attachLanguagePicker } from './language-picker'

async function render() {
  if (location.protocol !== 'file:') return
  const original = document.querySelector('body > pre:only-of-type')
  if (!original || original.childElementCount) return
  const filename = decodeURIComponent(location.pathname.split('/').pop()!)
  const source = original.textContent ?? ''
  const mode = renderMode(source)
  if (mode === 'native') return
  const detected = identify(filename)
  if (!eligible(filename, source, detected)) return

  const preference = readTheme()
  const root = document.createElement('main')
  root.id = 'sourcelens'
  root.dataset.mode = mode
  const lines = source.split('\n')
  const toolbar = createToolbar(filename, lines.length, source, root)
  root.append(toolbar)
  const inspect = mode === 'full'
  const reading = attachReading(root, source, inspect)
  const palette = createPalette()
  let engine: ReturnType<typeof createHighlighterCoreSync> | undefined
  const loaded = new Set<string>()
  let revision = 0
  async function highlight(lang: string, version: number) {
    const resources = await grammarsFor(lang, source)
    if (version !== revision) return
    engine ??= createHighlighterCoreSync({
      engine: createJavaScriptRegexEngine(),
      themes: themes.map(t => t.syntax),
      langs: [],
    })
    const missing = resources.filter(grammar => !loaded.has(grammar.name))
    if (missing.length) {
      engine.loadLanguageSync(...missing)
      missing.forEach(grammar => loaded.add(grammar.name))
    }
    return engine.codeToTokensWithThemes(source, { lang, themes: themeIds, includeExplanation: inspect ? 'scopeName' : false })
  }

  function buildReader(tokens: NonNullable<Awaited<ReturnType<typeof highlight>>> | { content: string, variants?: never }[][]) {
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
        if (token.variants) span.style.color = palette.tokenColor(token.variants)
        code.append(span)
      }
      const indent = code.textContent.match(/^[ \t]+/)?.[0] ?? ''
      let columns = 0
      for (const char of indent) columns += char === '\t' ? 2 - columns % 2 : 1
      row.dataset.indent = String(columns)
      if (columns >= 2) code.style.setProperty('--indent', columns + 'ch')
      row.append(code)
      reader.append(row)
    })
    if (reader.textContent !== source) throw new Error('Token text mismatch')
    return reader
  }

  let readerChanged: (() => void) | undefined
  let renderedLanguage: string | undefined
  async function select(lang: string) {
    // Even a no-op selection supersedes any earlier language request.
    const version = ++revision
    if (lang === renderedLanguage) return lang
    let structure: Structure | undefined
    let next: HTMLPreElement | undefined
    if (lang !== 'text') {
      try {
        const tokens = await highlight(lang, version)
        if (!tokens || version !== revision) return
        next = buildReader(tokens)
        if (inspect) structure = analyze(lines, tokens, lang)
      } catch {
        console.warn('SourceLens could not highlight ' + lang)
      }
    }
    if (version !== revision) return
    const previous = root.querySelector('pre')
    if (!next) {
      lang = 'text'
      next = buildReader(lines.map(content => [{ content }]))
    }
    const top = previous?.scrollTop ?? 0
    const left = previous?.scrollLeft ?? 0
    if (previous) previous.replaceWith(next)
    else root.append(next)
    reading.install(next, structure)
    next.scrollTo(left, top)
    // Newly encountered token combinations need their current theme variables.
    const active = root.dataset.theme
    if (active) {
      delete root.dataset.theme
      palette.apply(root, active)
    }
    renderedLanguage = lang
    readerChanged?.()
    return lang
  }


  await attachLanguagePicker(toolbar.querySelector<HTMLButtonElement>('.sl-lang')!, detected, select)
  attachPicker(toolbar.querySelector<HTMLButtonElement>('.sl-palette')!, root, await preference, palette.apply)
  const sheet = new CSSStyleSheet()
  sheet.replaceSync(readerCss)
  document.adoptedStyleSheets.push(sheet)
  document.body.replaceChildren(root)
  readerChanged = attachNavigation(root, source, lines.length, reading.reveal)
}

render().catch(() => console.warn('SourceLens could not display this file.'))
