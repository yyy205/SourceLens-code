import type { Structure } from './structure'
import { mapMatches } from './search'

export function attachReading(root: HTMLElement, source: string, fullMode: boolean) {
  const collapse = root.querySelector<HTMLButtonElement>('.sl-collapse')!
  const expand = root.querySelector<HTMLButtonElement>('.sl-expand')!
  let rows: HTMLElement[] = []
  let model: Structure | undefined
  const folded = new Set<number>()
  let activeBlock = -1
  let blocks: number[] = []
  let wordSelection: Range | undefined
  let revision = 0

  function clearWords() {
    revision++
    const selection = window.getSelection()
    if (wordSelection && selection?.rangeCount && selection.getRangeAt(0) === wordSelection) {
      selection.removeAllRanges()
    }
    wordSelection = undefined
    CSS.highlights.delete('sl-words')
    CSS.highlights.delete('sl-word')
  }
  document.addEventListener('pointerdown', clearWords)
  // Let the picker and navigation panels consume Escape before reading highlights.
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !e.isComposing && !e.defaultPrevented) {
      clearWords()
      CSS.highlights.delete('sl-pair')
    }
  })

  function paint() {
    let until = -1
    rows.forEach((row, i) => {
      if (row.hidden !== (i <= until)) row.hidden = i <= until
      if (folded.has(i)) until = Math.max(until, model!.folds.get(i)!)
    })
  }

  function setFold(i: number, closed: boolean) {
    if (closed === folded.has(i)) return
    if (closed) folded.add(i)
    else folded.delete(i)
    const row = rows[i]
    row.classList.toggle('sl-folded', closed)
    const control = row.querySelector<HTMLButtonElement>('.sl-toggle')!
    control.ariaExpanded = String(!closed)
    control.ariaLabel = (closed ? '展开' : '折叠') + '第 ' + (i + 1) + ' 行'
  }
  function toggleAll(closed: boolean) {
    if (!model) return
    for (const start of model.folds.keys()) setFold(start, closed)
    paint()
  }
  collapse.onclick = () => toggleAll(true)
  expand.onclick = () => toggleAll(false)

  // Navigation supplies one-based inclusive line numbers.
  function reveal(first: number, last = first) {
    if (!model || !folded.size) return
    let changed = false
    for (const start of folded) {
      if (start + 1 < last && model.folds.get(start)! + 1 >= first) {
        setFold(start, false)
        changed = true
      }
    }
    if (changed) paint()
  }

  function install(pre: HTMLElement, structure?: Structure) {
    clearWords()
    CSS.highlights.delete('sl-pair')
    activeBlock = -1
    folded.clear()
    model = structure
    rows = Array.from(pre.children) as HTMLElement[]
    collapse.hidden = expand.hidden = !model?.folds.size
    if (!model) return
    // Cache the innermost block for each line, including its closing delimiter.
    const stack: number[] = []
    const folds = model.folds
    blocks = rows.map((_, i) => {
      while (stack.length && folds.get(stack.at(-1)!)! < i) stack.pop()
      if (folds.has(i)) stack.push(i)
      return stack.at(-1) ?? -1
    })
    for (const start of folds.keys()) {
      const control = document.createElement('button')
      control.className = 'sl-toggle'
      control.ariaLabel = '折叠第 ' + (start + 1) + ' 行'
      control.ariaExpanded = 'true'
      const ns = 'http://www.w3.org/2000/svg'
      const svg = document.createElementNS(ns, 'svg')
      svg.setAttribute('viewBox', '0 0 16 16')
      const path = document.createElementNS(ns, 'path')
      path.setAttribute('d', 'M4 6l4 4 4-4')
      svg.append(path)
      control.append(svg)
      const more = document.createElement('button')
      more.className = 'sl-more'
      more.ariaLabel = '展开省略内容'
      control.onclick = more.onclick = () => {
        setFold(start, !folded.has(start))
        paint()
      }
      rows[start].prepend(control)
      rows[start].querySelector('.sl-code')!.append(more)
    }
  }

  function guide(line: number) {
    if (!model) return
    const start = blocks[line]
    if (start === activeBlock) return
    const update = (a: number, color: boolean) => {
      if (a < 0) return
      const column = rows[a].dataset.indent + 'ch'
      for (let i = a + 1; i <= model!.folds.get(a)!; i++) {
        if (color && Number(rows[i].dataset.indent) > Number(rows[a].dataset.indent)) {
          rows[i].style.setProperty('--active-guide', column)
        } else rows[i].style.removeProperty('--active-guide')
      }
    }
    update(activeBlock, false)
    update(start, true)
    activeBlock = start
  }

  function hit(event: MouseEvent) {
    const code = (event.target as Element).closest('.sl-code')
    if (!code || (event.target as Element).closest('button')) return
    const line = Number(code.parentElement!.dataset.number) - 1
    const caret = document.caretRangeFromPoint(event.clientX, event.clientY)
    if (!caret || !code.contains(caret.startContainer)) return
    const prefix = document.createRange()
    prefix.selectNodeContents(code)
    prefix.setEnd(caret.startContainer, caret.startOffset)
    if (!model) prefix.setStart(root.querySelector('pre')!, 0)
    let offset = (model?.starts[line] ?? 0) + prefix.toString().length
    if (caret.getBoundingClientRect().left > event.clientX) offset--
    return offset
  }

  function bracketRange(offset: number) {
    const starts = model!.starts
    let lo = 0, hi = starts.length
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1
      if (starts[mid] <= offset) lo = mid
      else hi = mid
    }
    let column = offset - starts[lo]
    const code = rows[lo].querySelector('.sl-code')!
    for (const token of code.children) {
      const length = token.textContent.length
      if (column < length) {
        const range = new Range()
        range.setStart(token.firstChild!, column)
        range.setEnd(token.firstChild!, column + 1)
        return range
      }
      column -= length
    }
  }

  root.addEventListener('click', event => {
    const row = (event.target as Element).closest<HTMLElement>('.sl-line')
    if (!row || !model || (event.target as Element).closest('button')) return
    guide(Number(row.dataset.number) - 1)
    CSS.highlights.delete('sl-pair')
    const offset = hit(event)
    if (offset === undefined) return
    const other = model.pairs.get(offset)
    if (other === undefined) return
    const a = bracketRange(offset), b = bracketRange(other)
    if (a && b) CSS.highlights.set('sl-pair', new Highlight(a, b))
  })

  root.addEventListener('dblclick', async event => {
    if (!fullMode) return
    const offset = hit(event)
    if (offset === undefined) return
    const pre = root.querySelector('pre')!
    const identifiers = /[$_\p{ID_Continue}\u200c\u200d]+/gu
    let token: RegExpExecArray | null
    while ((token = identifiers.exec(source)) && identifiers.lastIndex <= offset) {}
    identifiers.lastIndex = 0
    if (!token || token.index > offset || !/^[$_\p{ID_Start}]/u.test(token[0])) return
    const offsets: number[] = []
    let current = 0
    for (const m of source.matchAll(identifiers)) {
      if (m[0] !== token[0]) continue
      if (m.index === token.index) current = offsets.length / 2
      offsets.push(m.index, m.index + m[0].length)
    }
    const version = revision
    const result = await mapMatches(pre, new Uint32Array(offsets), () => version !== revision)
    if (!result || version !== revision) return
    const range = result.ranges[current]
    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(range)
    wordSelection = range
    result.matches.delete(range)
    result.matches.priority = -1
    CSS.highlights.set('sl-words', result.matches)
    CSS.highlights.set('sl-word', new Highlight(range))
  })
  return { install, reveal }
}
