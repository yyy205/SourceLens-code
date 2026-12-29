import darkPlus from 'shiki/themes/dark-plus.mjs'
import githubDark from 'shiki/themes/github-dark.mjs'
import tokyoNight from 'shiki/themes/tokyo-night.mjs'
import mocha from 'shiki/themes/catppuccin-mocha.mjs'
import githubLight from 'shiki/themes/github-light.mjs'
import solarized from 'shiki/themes/solarized-light.mjs'

declare const chrome: {
  storage: { local: {
    get(key: string): Promise<{ theme?: unknown }>
    set(value: { theme: string }): Promise<void>
  } }
}

export const themes = [
  { syntax: darkPlus, label: 'Dark+', accent: '#88caff', sample: '#ce9178' },
  { syntax: githubDark, label: 'GitHub Dark', accent: '#79b8ff', sample: '#f97583' },
  { syntax: tokyoNight, label: 'Tokyo Night', accent: '#82aaff', sample: '#bb9af7' },
  { syntax: mocha, label: 'Catppuccin Mocha', accent: '#89b4fa', sample: '#f5c2e7' },
  { syntax: githubLight, label: 'GitHub Light', accent: '#0366d6', sample: '#d73a49' },
  { syntax: solarized, label: 'Solarized Light', accent: '#006e87', sample: '#b58900' },
]

export const themeIds = Object.fromEntries(themes.map(({ syntax }) => [syntax.name, syntax.name]))

export async function readTheme(): Promise<string> {
  try {
    const { theme } = await chrome.storage.local.get('theme')
    if (typeof theme === 'string' && (theme === 'system' || Object.hasOwn(themeIds, theme))) return theme
  } catch {
    console.warn('SourceLens could not read the theme.')
  }
  return 'dark-plus'
}

// A single variable per distinct combination of six token colors.
export function createPalette() {
  const slots = new Map<string, string>()
  const palettes = themes.map(() => new Map<string, string>())
  function tokenColor(variants: Record<string, { color?: string }>) {
    const colors = themes.map(({ syntax }) => variants[syntax.name!].color ?? 'var(--code-color)')
    const key = colors.join('|')
    let slot = slots.get(key)
    if (!slot) {
      slot = '--syntax-' + slots.size
      slots.set(key, slot)
      colors.forEach((color, i) => palettes[i].set(slot!, color))
    }
    return 'var(' + slot + ')'
  }

  function apply(root: HTMLElement, id: string) {
    if (root.dataset.theme === id) return
    const index = themes.findIndex(({ syntax }) => syntax.name === id)
    const { syntax, accent } = themes[index]
    const colors = syntax.colors!
    const vars = {
      'reader-bg': colors['editor.background'],
      'toolbar-bg': colors['sideBar.background'] ?? '#252526',
      'code-color': colors['editor.foreground'],
      'line-hover-bg': colors['editor.lineHighlightBackground'] ?? '#272729',
      'indent-guide-color': colors['editorIndentGuide.background1'] ?? 'var(--border-color)',
      'accent-color': accent,
      'brand-page': syntax.type === 'dark' ? '#E0E6FF' : '#0B1543',
      'brand-bookmark': syntax.type === 'dark' ? '#8878FF' : '#402DDD',
      'selection-bg': colors['editor.selectionBackground'] ?? '#264f78',
    }
    root.dataset.theme = id
    root.style.colorScheme = syntax.type!
    for (const [key, value] of Object.entries(vars)) root.style.setProperty('--' + key, value)
    palettes[index].forEach((value, key) => root.style.setProperty(key, value))
  }
  return { tokenColor, apply }
}

export function attachPicker(trigger: HTMLButtonElement, root: HTMLElement, saved: string,
  apply: (root: HTMLElement, id: string) => void) {
  const system = matchMedia('(prefers-color-scheme: dark)')
  let preview = ''
  let pending: string | undefined
  let writes = Promise.resolve()
  function refresh() {
    const choice = preview || pending || saved
    const github = system.matches ? 'github-dark' : 'github-light'
    apply(root, choice === 'system' ? github : choice)
  }
  system.onchange = refresh
  refresh()

  const panel = document.createElement('div')
  panel.id = 'sl-themes'
  panel.role = 'menu'
  panel.ariaLabel = '选择主题'
  panel.hidden = true
  trigger.setAttribute('aria-haspopup', 'menu')
  trigger.setAttribute('aria-controls', panel.id)
  trigger.ariaExpanded = 'false'
  trigger.after(panel)
  const items: HTMLButtonElement[] = []

  function close() {
    panel.hidden = true
    trigger.ariaExpanded = 'false'
    preview = ''
    refresh()
  }

  function option(id: string, label: string, swatches: string[]) {
    const item = document.createElement('button')
    item.type = 'button'
    item.role = 'menuitemradio'
    item.tabIndex = -1
    item.value = id
    item.textContent = label
    const strip = document.createElement('span')
    for (const color of swatches) {
      const chip = document.createElement('i')
      chip.style.background = color
      strip.append(chip)
    }
    item.prepend(strip)
    item.onmouseenter = () => {
      preview = id
      refresh()
    }
    item.onmouseleave = () => {
      preview = ''
      refresh()
    }
    item.onclick = () => {
      pending = id
      close()
      trigger.focus()
      // Serialize writes so a failed save rolls back to the last confirmed choice.
      const write = writes.then(async () => {
        try {
          await chrome.storage.local.set({ theme: id })
          saved = id
        } catch {
          console.warn('SourceLens could not save the theme.')
        }
        if (write === writes) {
          pending = undefined
          refresh()
          if (!panel.hidden) markChoice()
        }
      })
      writes = write
    }
    panel.append(item)
    items.push(item)
  }

  option('system', '跟随系统', ['#24292e', '#fff'])
  for (const type of ['dark', 'light']) {
    const heading = document.createElement('div')
    heading.textContent = type === 'dark' ? '深色' : '浅色'
    panel.append(heading)
    for (const { syntax, label, accent, sample } of themes) {
      if (syntax.type === type) option(syntax.name!, label, [syntax.colors!['editor.background'], accent, sample])
    }
  }

  function markChoice() {
    const selected = pending ?? saved
    for (const item of items) item.ariaChecked = String(item.value === selected)
    return items.find(item => item.value === selected)!
  }

  trigger.onclick = () => {
    if (!panel.hidden) return close()
    panel.hidden = false
    trigger.ariaExpanded = 'true'
    markChoice().focus()
  }
  document.addEventListener('pointerdown', event => {
    const target = event.target as Node
    if (!panel.hidden && !panel.contains(target) && !trigger.contains(target)) close()
  })
  document.addEventListener('focusin', event => {
    if (!panel.hidden && !panel.contains(event.target as Node) && event.target !== trigger) close()
  })
  document.addEventListener('keydown', event => {
    if (panel.hidden || event.isComposing || event.defaultPrevented) return
    if (event.key === 'Escape' || event.key === 'Tab') {
      if (event.key === 'Escape') event.preventDefault()
      close()
      trigger.focus()
      return
    }
    const index = items.indexOf(document.activeElement as HTMLButtonElement)
    const next = new Map([
      ['ArrowDown', (index + 1) % items.length], ['ArrowUp', (index + items.length - 1) % items.length],
      ['Home', 0], ['End', items.length - 1],
    ]).get(event.key)
    if (next === undefined) return
    event.preventDefault()
    items[next].focus()
    preview = items[next].value
    refresh()
  })
}
