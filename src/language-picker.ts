import { languages, searchLanguages } from './languages'

export async function attachLanguagePicker(trigger: HTMLButtonElement, detected: string,
  select: (id: string) => Promise<string | undefined>) {
  const panel = document.createElement('div')
  panel.id = 'sl-languages'
  panel.hidden = true
  const input = document.createElement('input')
  input.type = 'search'
  input.placeholder = '搜索语言或扩展名'
  input.ariaLabel = input.placeholder
  input.autocomplete = 'off'
  const list = document.createElement('div')
  list.id = 'sl-options'
  list.role = 'listbox'
  list.ariaLabel = '语言'
  input.role = 'combobox'
  input.setAttribute('aria-controls', list.id)
  input.ariaExpanded = 'true'
  panel.append(input, list)
  trigger.after(panel)
  trigger.ariaLabel = '选择语言'
  trigger.ariaExpanded = 'false'
  trigger.setAttribute('aria-controls', panel.id)
  trigger.setAttribute('aria-haspopup', 'listbox')
  let choice = 'auto'
  const name = (id: string) => languages.get(id)?.name ?? 'Plain Text'

  async function choose(id: string) {
    const requested = id === 'auto' ? detected : id
    const actual = await select(requested)
    if (!actual) return
    choice = requested === actual ? id : 'text'
    trigger.textContent = name(actual)
    trigger.title = name(actual)
  }

  function close() {
    trigger.ariaExpanded = 'false'
    panel.hidden = true
  }

  let active = 0
  function activate(index: number) {
    list.querySelector('.sl-active')?.classList.remove('sl-active')
    input.removeAttribute('aria-activedescendant')
    if (!list.children.length) return
    active = (index + list.children.length) % list.children.length
    const node = list.children[active]
    node.classList.add('sl-active')
    input.setAttribute('aria-activedescendant', node.id)
    node.scrollIntoView({ block: 'nearest' })
  }

  function populate() {
    const query = input.value.trim()
    const options = [
      ...(!query ? [{ id: 'auto', name: '自动识别 · ' + name(detected) }] : []),
      ...(!query || /^(plain|text|txt|纯文本)/i.test(query) ? [{ id: 'text', name: 'Plain Text' }] : []),
      ...searchLanguages(query),
    ]
    list.replaceChildren(...options.map(({ id, name }, index) => {
      const node = document.createElement('div')
      node.id = 'sl-option-' + index
      node.role = 'option'
      node.ariaSelected = String(choice === id)
      node.textContent = name
      node.onclick = () => {
        close()
        trigger.focus()
        void choose(id)
      }
      return node
    }))
    activate(query ? 0 : Math.max(0, options.findIndex(item => item.id === choice)))
  }

  trigger.onclick = () => {
    if (!panel.hidden) return close()
    trigger.ariaExpanded = 'true'
    panel.hidden = false
    input.value = ''
    input.focus()
    populate()
  }
  input.oninput = populate
  trigger.onkeydown = input.onkeydown = event => {
    if (panel.hidden || event.isComposing) return
    if (event.key === 'Escape') {
      event.preventDefault()
      close()
      trigger.focus()
      return
    }
    if (event.target !== input) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      activate(active + (event.key === 'ArrowDown' ? 1 : -1))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const option = list.children[active] as HTMLElement | undefined
      option?.click()
    }
  }
  list.onmousedown = event => event.preventDefault()
  for (const event of ['pointerdown', 'focusin']) {
    document.addEventListener(event, e => {
      const target = e.target as Node
      if (!panel.hidden && !panel.contains(target) && !trigger.contains(target)) close()
    })
  }
  await choose('auto')
}
