import type { ThemedTokenWithVariants } from 'shiki/core'

export interface Structure {
  folds: Map<number, number>
  pairs: Map<number, number>
  starts: number[]
}

export function withinBudget(source: string, lines: number) {
  return source.length <= 300_000 && lines <= 10_000
}

const braceLanguages = new Set([
  'javascript', 'typescript', 'jsx', 'tsx', 'vue', 'css', 'less', 'scss', 'json', 'jsonc', 'json5',
])
const voidTags = new Set('area base br col embed hr img input link meta param source track wbr'.split(' '))
const opening = '([{'
const closing = ')]}'

// Coordinates are zero-based logical lines and UTF-16 offsets, independent of wrapping.
export function analyze(lines: string[], tokens: ThemedTokenWithVariants[][], lang: string): Structure {
  const folds = new Map<number, number>()
  const pairs = new Map<number, number>()
  const starts: number[] = []
  const brackets: { char: string, line: number, offset: number }[] = []
  const tags: { name: string, line: number }[] = []
  let tag: { name: string, line: number, close: boolean } | undefined
  const python: { line: number, indent: number }[] = []
  let previous = -1
  let offset = 0

  function fold(start: number, end: number) {
    if (end > start && end > (folds.get(start) ?? start)) folds.set(start, end)
  }

  function finishTag(line: number, column: number) {
    if (!tag) return
    const { name, close } = tag
    if (close) {
      const top = tags.at(-1)
      if (top?.name === name) {
        tags.pop()
        if (!lines[line].slice(column + 1).trim()) fold(top.line, line)
      } else tags.length = 0
    } else if (!voidTags.has(name) && lines[line][column - 1] !== '/') {
      tags.push(tag)
    }
    tag = undefined
  }

  lines.forEach((text, line) => {
    starts.push(offset)
    let column = 0
    let consumed = 0
    let pythonCode = ''
    for (const token of tokens[line]) {
      column += token.content.length
      // Split theme variants can repeat the same underlying explanation spans.
      if (column <= consumed) continue
      for (const part of token.explanation ?? []) {
        const at = consumed
        if (!text.startsWith(part.content, at)) break
        consumed += part.content.length
        const ignored = part.scopes.some(s => /^(comment|string|regexp)(\.|$)/.test(s.scopeName))
        if (lang === 'python' && !ignored) pythonCode += part.content
        if (ignored) continue
        const scope = part.scopes.at(-1)?.scopeName ?? ''
        if (lang === 'vue' && scope.startsWith('punctuation.definition.tag.')) {
          if (part.content.includes('<')) {
            const match = /^<(\/?)([\w.:-]+)/.exec(text.slice(at))
            tag = match ? { name: match[2].toLowerCase(), close: !!match[1], line } : undefined
          }
          if (part.content.endsWith('>')) finishTag(line, consumed - 1)
        }
        if (lang === 'vue' && !part.scopes.some(s => s.scopeName.startsWith('source.'))) continue
        for (let i = 0; i < part.content.length; i++) {
          const char = part.content[i]
          const pos = offset + at + i
          if (opening.includes(char)) {
            brackets.push({ char, line, offset: pos })
          } else if (closing.includes(char)) {
            const top = brackets.pop()
            if (!top || top.char !== opening[closing.indexOf(char)]) {
              brackets.length = 0
              continue
            }
            pairs.set(top.offset, pos)
            pairs.set(pos, top.offset)
            if (line > top.line && braceLanguages.has(lang) && char !== ')') {
              // Keep a shared closing/opening line (e.g. } else {) visible.
              const tail = text.slice(at + i + 1)
              fold(top.line, /^[\s;,)]*(?:\/\/.*)?$/.test(tail) ? line : line - 1)
            }
          }
        }
      }
    }
    if (consumed !== text.length) {
      brackets.length = tags.length = 0
      tag = undefined
    }
    if (lang === 'python' && pythonCode.trim()) {
      const indent = text.match(/^[ \t]*/)![0].replaceAll('\t', '        ').length
      while (python.length && indent <= python.at(-1)!.indent) {
        fold(python.pop()!.line, previous)
      }
      if (/^\s*(?:async\s+)?(?:class|def|if|elif|else|for|while|try|except|finally|with|match|case)\b.*:\s*$/.test(pythonCode)) {
        python.push({ line, indent })
      }
      previous = line
    }
    offset += text.length + 1
  })
  for (const block of python) fold(block.line, previous)
  return { folds, pairs, starts }
}
