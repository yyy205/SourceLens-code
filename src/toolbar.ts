import brandSvg from '../assets/brand/logo.svg?raw'

const icons = {
  collapse: 'M6 4l6 6 6-6M6 20l6-6 6 6',
  expandAll: 'M6 9l6-6 6 6M6 15l6 6 6-6',
  find: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
  goto: 'M4 5h16M4 19h16M3 12h10m-4-4 4 4-4 4m8-4h4',
  link: 'M10 14l4-4m-6 1-2 2a4 4 0 0 0 6 6l2-2m2-4 2-2a4 4 0 0 0-6-6l-2 2',
  palette: 'M12 3a9 9 0 1 0 0 18c2 0 2-2 1-3.5S13 14 15 14h3c5 0 4-11-6-11ZM7 12h.6M10 8h.6M15 8h.6',
  wrap: 'M3 5h18M3 11h14a4 4 0 0 1 0 8h-5m3-3-3 3 3 3M3 19h4',
  copy: 'M9 9h12v12H9zM5 15H3V3h12v2',
  done: 'M4 12l5 5L20 6',
  expand: 'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
  shrink: 'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5',
}

export function createToolbar(filename: string, count: number, source: string, root: HTMLElement) {
  const bar = document.createElement('header')
  function label(name: string, text: string) {
    const node = document.createElement('span')
    node.className = name
    node.textContent = text
    bar.append(node)
    return node
  }
  const brand = label('sl-brand', 'SourceLens')
  const logo = new DOMParser().parseFromString(brandSvg, 'image/svg+xml').documentElement
  logo.setAttribute('aria-hidden', 'true')
  brand.prepend(logo)
  label('sl-file', filename).title = filename
  const language = document.createElement('button')
  language.type = 'button'
  language.className = 'sl-lang'
  bar.append(language)
  label('sl-count', count + ' 行')

  function button(name: string, icon: keyof typeof icons) {
    const el = document.createElement('button')
    el.type = 'button'
    el.ariaLabel = name
    const ns = 'http://www.w3.org/2000/svg'
    const svg = document.createElementNS(ns, 'svg')
    svg.setAttribute('viewBox', '0 0 24 24')
    svg.setAttribute('aria-hidden', 'true')
    const path = document.createElementNS(ns, 'path')
    path.setAttribute('d', icons[icon])
    svg.append(path)
    el.append(svg)
    bar.append(el)
    return { el, path }
  }

  button('搜索源码', 'find').el.className = 'sl-find'
  button('跳转到行', 'goto').el.className = 'sl-goto'
  const link = button('复制行链接', 'link').el
  link.className = 'sl-link'
  link.hidden = true
  button('全部折叠', 'collapse').el.className = 'sl-collapse'
  button('全部展开', 'expandAll').el.className = 'sl-expand'
  button('选择主题', 'palette').el.className = 'sl-palette'
  const wrap = button('自动换行', 'wrap').el
  wrap.dataset.action = 'wrap'
  wrap.ariaPressed = 'false'
  wrap.onclick = () => {
    wrap.ariaPressed = String(root.classList.toggle('sl-wrap'))
  }

  const copy = button('复制全部源码', 'copy')
  let timer: number
  copy.el.onclick = async () => {
    try {
      await navigator.clipboard.writeText(source)
      copy.el.ariaLabel = '已复制'
      copy.path.setAttribute('d', icons.done)
    } catch {
      copy.el.ariaLabel = '复制失败'
    }
    copy.el.classList.add('sl-feedback')
    clearTimeout(timer)
    timer = window.setTimeout(() => {
      copy.el.classList.remove('sl-feedback')
      copy.el.ariaLabel = '复制全部源码'
      copy.path.setAttribute('d', icons.copy)
    }, 1500)
  }

  const full = button('全屏阅读', 'expand')
  full.el.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await root.requestFullscreen()
    } catch {
      console.warn('SourceLens could not change fullscreen mode.')
    }
  }
  root.onfullscreenchange = () => {
    const active = document.fullscreenElement === root
    full.el.ariaLabel = active ? '退出全屏' : '全屏阅读'
    full.path.setAttribute('d', active ? icons.shrink : icons.expand)
  }
  return bar
}
