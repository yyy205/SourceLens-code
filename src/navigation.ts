import { createSearch } from './search'

export function attachNavigation(root: HTMLElement, source: string, count: number, revealLines: (a: number, b: number) => void) {
  const find = root.querySelector<HTMLButtonElement>('.sl-find')!
  const go = root.querySelector<HTMLButtonElement>('.sl-goto')!
  const link = root.querySelector<HTMLButtonElement>('.sl-link')!
  const reader = () => root.querySelector('pre')!
  const row = (n: number) => reader().children[n - 1] as HTMLElement
  const searchPanel = document.createElement('div')
  const jumpPanel = document.createElement('div')
  const search = createSearch(root, source, searchPanel, revealLines)
  const jump = document.createElement('input')
  jump.ariaLabel = '行号'
  jump.placeholder = '跳转到行 (1–' + count + ')'
  jump.inputMode = 'numeric'
  const hint = document.createElement('output')
  const submit = document.createElement('button')
  submit.textContent = '跳转'
  jumpPanel.append(jump, hint, submit)

  function close() {
    search.clear()
    searchPanel.hidden = jumpPanel.hidden = true
    go.ariaExpanded = find.ariaExpanded = 'false'
  }
  for (const panel of [searchPanel, jumpPanel]) {
    panel.className = 'sl-navigation'
    const dismiss = document.createElement('button')
    dismiss.ariaLabel = '关闭'
    dismiss.textContent = '×'
    dismiss.onclick = close
    panel.append(dismiss)
    root.append(panel)
  }
  close()

  function open(trigger: HTMLButtonElement) {
    close()
    const isFind = trigger === find
    const input = isFind ? search.input : jump
    const panel = isFind ? searchPanel : jumpPanel
    trigger.ariaExpanded = 'true'
    panel.hidden = false
    input.focus()
    input.select()
    if (isFind) search.search()
    else hint.value = ''
  }
  find.onclick = () => searchPanel.hidden ? open(find) : close()
  go.onclick = () => jumpPanel.hidden ? open(go) : close()
  document.addEventListener('keydown', event => {
    if (!root.isConnected || event.isComposing || event.defaultPrevented) return
    const key = event.key.toLowerCase()
    if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && (key === 'f' || key === 'g')) {
      event.preventDefault()
      open(key === 'f' ? find : go)
    } else if (key === 'escape') {
      if (!searchPanel.hidden || !jumpPanel.hidden) {
        event.preventDefault()
        const trigger = searchPanel.hidden ? go : find
        close()
        trigger.focus()
      } else if (temporary) {
        resetJump()
      }
    }
  })

  function locate(start: number, end = start) {
    revealLines(start, end)
    const pre = reader()
    const first = row(start).getBoundingClientRect()
    const height = row(end).getBoundingClientRect().bottom - first.top
    const area = pre.getBoundingClientRect()
    const space = searchPanel.hidden ? 12 : searchPanel.offsetHeight + 16
    const offset = Math.max(space, (area.height - height) / 2)
    pre.scrollTop += first.top - area.top - offset
    pre.scrollLeft = 0
  }

  let anchor = 0
  let start = 0
  let end = 0
  let temporary = 0
  let timer: number
  function resetJump() {
    clearTimeout(timer)
    if (temporary) row(temporary).classList.remove('sl-jump')
    temporary = 0
    link.hidden = !start
  }
  function navigate() {
    const n = Number(jump.value)
    if (!/^\d+$/.test(jump.value) || n < 1 || n > count) {
      hint.value = '请输入 1–' + count
      return
    }
    close()
    resetJump()
    temporary = n
    link.hidden = false
    row(n).classList.add('sl-jump')
    locate(n)
    timer = window.setTimeout(resetJump, 2500)
  }
  submit.onclick = navigate
  jump.oninput = () => { hint.value = '' }
  jump.onkeydown = event => {
    if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault()
      navigate()
    }
  }

  function paintSelection() {
    const rows = reader().children
    for (let i = start; i && i <= end; i++) rows[i - 1].classList.add('sl-selected')
  }
  function readHash(scroll: boolean) {
    resetJump()
    for (const node of root.querySelectorAll('.sl-selected')) node.classList.remove('sl-selected')
    const match = /^#L([1-9]\d*)(?:-L([1-9]\d*))?$/.exec(location.hash)
    const a = Number(match?.[1])
    const b = Number(match?.[2] ?? a)
    start = end = 0
    if (a <= b && b <= count) {
      start = a
      end = b
      paintSelection()
      if (scroll) locate(start, end)
    }
    link.hidden = !start
    if (scroll) anchor = start
  }
  const fragment = (a: number, b: number) => '#L' + a + (a === b ? '' : '-L' + b)
  let clicked = ''
  window.addEventListener('hashchange', () => {
    if (clicked !== location.hash) readHash(true)
    clicked = ''
  })
  readHash(true)

  // The gutter is a generated ::before, never part of the source text.
  function gutter(event: MouseEvent) {
    const line = event.target as HTMLElement
    if (!line.classList.contains('sl-line')) return
    if (event.clientX < line.querySelector('.sl-code')!.getBoundingClientRect().left - 18) return Number(line.dataset.number)
  }
  root.addEventListener('mousedown', event => {
    if (gutter(event)) event.preventDefault()
  })
  root.addEventListener('click', event => {
    const n = gutter(event)
    if (!n) return
    if (!event.shiftKey || !anchor) anchor = n
    const hash = fragment(Math.min(anchor, n), Math.max(anchor, n))
    if (location.hash !== hash) {
      clicked = hash
      location.hash = hash
    }
    readHash(false)
  })

  let feedback: number
  link.onclick = async () => {
    const url = new URL(location.href)
    url.hash = temporary ? fragment(temporary, temporary) : fragment(start, end)
    try {
      await navigator.clipboard.writeText(url.href)
      link.ariaLabel = '已复制行链接'
    } catch {
      link.ariaLabel = '复制失败'
    }
    link.classList.add('sl-feedback')
    clearTimeout(feedback)
    feedback = window.setTimeout(() => {
      link.classList.remove('sl-feedback')
      link.ariaLabel = '复制行链接'
    }, 1400)
  }

  root.querySelector('button[data-action="wrap"]')!.addEventListener('click', () => {
    if (!searchPanel.hidden) search.reveal()
    else if (temporary) locate(temporary)
    else if (start) locate(start, end)
  })
  return () => {
    paintSelection()
    if (temporary) row(temporary).classList.add('sl-jump')
    if (!searchPanel.hidden) search.search(true)
  }
}
