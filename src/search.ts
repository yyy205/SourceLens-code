/// <reference types="vite/client" />
import SearchWorker from './search.worker?worker&inline'
import type { Query, SearchResult } from './search.worker'

// Shiki splits the text into many spans. Walk their text nodes once in match order.
export async function mapMatches(pre: HTMLElement, offsets: Uint32Array, cancelled: () => boolean) {
  const walker = document.createTreeWalker(pre, NodeFilter.SHOW_TEXT)
  let node = walker.nextNode() as Text
  let base = 0
  function point(offset: number, end: boolean): [Text, number] {
    while (offset > base + node.length || (!end && offset === base + node.length)) {
      base += node.length
      node = walker.nextNode() as Text
    }
    return [node, offset - base]
  }
  const matches = new Highlight()
  const ranges: Range[] = []
  for (let i = 0; i < offsets.length; i += 2) {
    const range = new Range()
    range.setStart(...point(offsets[i], false))
    range.setEnd(...point(offsets[i + 1], true))
    ranges.push(range)
    matches.add(range)
    if (ranges.length % 2048 === 0) {
      await new Promise(resolve => setTimeout(resolve, 0))
      if (cancelled()) return
    }
  }
  return { ranges, matches }
}

export function createSearch(root: HTMLElement, source: string, panel: HTMLElement, revealLines: (a: number, b: number) => void) {
  const input = document.createElement('input')
  input.placeholder = '在源码中查找'
  input.ariaLabel = input.placeholder
  input.spellcheck = false
  panel.append(input)

  function button(text: string, title: string, toggle = false) {
    const el = document.createElement('button')
    el.textContent = text
    el.title = title
    el.ariaLabel = title
    if (toggle) {
      el.ariaPressed = 'false'
      el.onclick = () => {
        el.ariaPressed = String(el.ariaPressed !== 'true')
        input.focus()
        search()
      }
    }
    panel.append(el)
    return el
  }
  const exact = button('Aa', '区分大小写', true)
  const word = button('ab', '全字匹配', true)
  word.style.textDecoration = 'underline'
  const regex = button('.*', '正则表达式', true)
  const status = document.createElement('output')
  panel.append(status)
  button('↑', '上一个匹配项').onclick = () => move(-1)
  button('↓', '下一个匹配项').onclick = () => move(1)

  let ranges: Range[] = []
  let index = 0
  let truncated = false
  let timer: number
  let generation = 0
  let worker: Worker | undefined

  function clear() {
    generation++
    panel.classList.remove('sl-below')
    clearTimeout(timer)
    worker?.terminate()
    worker = undefined
    ranges = []
    CSS.highlights.delete('sl-matches')
    CSS.highlights.delete('sl-current')
    status.value = ''
  }

  function reveal() {
    const range = ranges[index]
    if (!range) return
    const line = (node: Node) => Number(node.parentElement?.closest<HTMLElement>('.sl-line')?.dataset.number)
    const first = line(range.startContainer)
    const last = line(range.endContainer)
    if (first || last) revealLines(first || last, last || first)
    panel.classList.remove('sl-below')
    const rect = range.getClientRects()[0]
    if (!rect) return
    const pre = root.querySelector('pre')!
    const area = pre.getBoundingClientRect()
    const box = panel.getBoundingClientRect()
    if (rect.top < area.top || (rect.top < box.bottom && rect.right > box.left) || rect.bottom > area.bottom) {
      pre.scrollTop += rect.top - area.top - area.height / 2
    }
    if (rect.right > area.right || rect.left < area.left) {
      pre.scrollLeft += rect.left - area.left - area.width / 3
    }
    const visible = range.getClientRects()[0]
    if (visible.top < box.bottom && visible.right > box.left) {
      panel.classList.add('sl-below')
    }
  }

  function move(step: number) {
    if (!ranges.length) return
    index = (index + step + ranges.length) % ranges.length
    const current = new Highlight(ranges[index])
    current.priority = 1
    CSS.highlights.set('sl-current', current)
    status.value = (index + 1) + ' / ' + ranges.length +
      (truncated ? '+ 个匹配结果，仅展示前 ' + ranges.length + ' 个' : '')
    reveal()
  }

  function search(keepIndex = false) {
    clear()
    if (!keepIndex) index = 0
    if (!input.value || panel.hidden) return
    const query: Query = {
      source, term: input.value, regex: regex.ariaPressed === 'true',
      exact: exact.ariaPressed === 'true', word: word.ariaPressed === 'true',
    }
    status.value = '查找中'
    timer = window.setTimeout(() => {
      const fail = (message: string) => {
        clear()
        status.value = message
      }
      try {
        const task = new SearchWorker()
        worker = task
        task.onerror = () => {
          if (task === worker) fail('搜索不可用')
        }
        task.onmessage = async ({ data }: MessageEvent<SearchResult | null>) => {
          if (task !== worker) return
          clear()
          if (!data) return fail('无效正则')
          if (!data.offsets.length) return fail('无结果')
          const version = generation
          const result = await mapMatches(root.querySelector('pre')!, data.offsets, () => version !== generation)
          if (!result || version !== generation) return
          truncated = data.truncated
          ranges = result.ranges
          CSS.highlights.set('sl-matches', result.matches)
          move(0)
        }
        timer = window.setTimeout(() => fail('搜索超时'), 1500)
        task.postMessage(query)
      } catch {
        fail('搜索不可用')
      }
    }, 80)
  }

  input.oninput = () => search()
  input.onkeydown = event => {
    if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault()
      move(event.shiftKey ? -1 : 1)
    }
  }
  return { input, clear, reveal, search }
}
