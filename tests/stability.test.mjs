import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

test('SourceLens stability', async t => {
  const dist = resolve('dist')
  const browser = await chromium.launchPersistentContext('', {
    channel: 'chromium', args: ['--disable-extensions-except=' + dist, '--load-extension=' + dist],
  })
  const dir = await mkdtemp(join(tmpdir(), 'sl-stability-'))
  t.after(async () => {
    await browser.close()
    await rm(dir, { recursive: true, force: true })
  })
  const source = 'function sample() {\n  return 42\n}\n' + 'const needle = 1\n'.repeat(90)
  const file = join(dir, 'sample.js')
  await writeFile(file, source)
  const page = await browser.newPage()
  page.setDefaultTimeout(4000)
  const pre = page.locator('#sourcelens pre')
  const language = page.locator('.sl-lang')
  const palette = page.locator('.sl-palette')
  const press = key => page.keyboard.press(key)
  const session = await browser.newCDPSession(page)
  let contextId
  session.on('Runtime.executionContextCreated', ({ context }) => {
    if (context.origin.startsWith('chrome-extension://')) contextId = context.id
  })
  await session.send('Runtime.enable')
  // Inject failures only into this test page's isolated content-script world.
  async function isolated(expression) {
    assert.ok(contextId)
    const { result, exceptionDetails } = await session.send('Runtime.evaluate', {
      contextId, expression, awaitPromise: true, returnByValue: true,
    })
    assert.equal(exceptionDetails, undefined)
    return result.value
  }
  async function open() {
    await page.goto('about:blank')
    await page.goto(pathToFileURL(file).href + '#L5-L6')
    await pre.waitFor()
  }
  async function search() {
    await press('Control+f')
    await page.getByLabel('在源码中查找').fill('needle')
    await page.getByText('1 / 90', { exact: true }).waitFor()
  }
  async function choose(name) {
    await language.click()
    await page.getByRole('option', { name, exact: true }).click()
  }

  await t.test('local HTML with conflicting names keeps its DOM, style and geometry', async () => {
    const html = '<!doctype html><style>body{margin:13px}header{height:61px}</style>' +
      '<main id="sourcelens"><header><button class="sl-find">Find</button></header>' +
      '<div id="sl-themes"><button>Test</button></div><div id="sl-languages">' +
      '<div id="sl-options"><div class="sl-active">Notes</div></div></div>' +
      '<pre><span class="sl-line"><span class="sl-code">let i</span></span></pre></main>'
    const snapshot = () => page.evaluate(() => ({
      dom: document.documentElement.outerHTML,
      layout: [...document.body.querySelectorAll('*')].map(node => {
        const css = getComputedStyle(node)
        return [node.getBoundingClientRect().toJSON(), css.display, css.position, css.color,
          css.backgroundColor, css.font, css.padding, getComputedStyle(node, '::before').content]
      }),
    }))
    const path = join(dir, 'notes.html')
    await writeFile(path, html)
    await page.goto('data:text/html,' + encodeURIComponent(html))
    const baseline = await snapshot()
    await page.goto(pathToFileURL(path).href)
    assert.deepEqual(await snapshot(), baseline)
  })

  await t.test('same effective language preserves nodes, matches, folds, lines and scroll', async () => {
    await open()
    await page.locator('.sl-toggle').click()
    await search()
    await pre.evaluate(n => {
      n.scrollTop = 520
      window.original = [n, n.querySelector('.sl-code'), CSS.highlights.get('sl-current')]
    })
    for (const choice of ['JavaScript', '自动识别 · JavaScript']) {
      await choose(choice)
      await language.click()
      assert.equal(await page.getByRole('option', { selected: true }).textContent(), choice)
      await press('Escape')
      assert.equal(await pre.evaluate(n => window.original[0] === n &&
        window.original[1] === n.querySelector('.sl-code') &&
        window.original[2] === CSS.highlights.get('sl-current')), true)
      assert.equal(await pre.evaluate(n => n.scrollTop), 520)
      assert.equal(await pre.locator('.sl-folded').count(), 1)
      assert.equal(await pre.locator('.sl-selected').count(), 2)
      assert.equal(await pre.textContent(), source)
    }
  })

  await t.test('reselecting current language supersedes a pending switch', async () => {
    await open()
    const original = await pre.elementHandle()
    await isolated(`{
      const fetchGrammar = fetch
      const gate = new Promise(resolve => globalThis.releaseGrammar = resolve)
      globalThis.fetch = async (...args) => {
        if (String(args[0]).endsWith('/python.json')) {
          console.log('test: waiting for Python')
          const response = await fetchGrammar(...args)
          const grammar = await response.json()
          const name = grammar.name
          globalThis.pythonReads = 0
          Object.defineProperty(grammar, 'name', {
            configurable: true, enumerable: true,
            get() { globalThis.pythonReads++; return name },
          })
          await gate
          setTimeout(() => console.log('test: Python delivered'), 0)
          return { ok: true, json: async () => grammar }
        }
        return fetchGrammar(...args)
      }
    }`)
    const waiting = page.waitForEvent('console', msg => msg.text() === 'test: waiting for Python')
    await choose('Python')
    await waiting
    await choose('JavaScript')
    const delivered = page.waitForEvent('console', msg => msg.text() === 'test: Python delivered')
    await isolated('releaseGrammar()')
    await delivered
    // Discard stale work before checking or registering any new Shiki grammar.
    assert.equal(await isolated('globalThis.pythonReads'), 0)
    assert.equal(await language.textContent(), 'JavaScript')
    assert.ok(await original.evaluate(n => n.isConnected))
    await choose('Python')
    await page.locator('.sl-lang', { hasText: 'Python' }).waitFor()
    assert.ok(await isolated('globalThis.pythonReads') > 0)
    assert.equal(await original.evaluate(n => n.isConnected), false)
    await choose('JavaScript')
    await page.locator('.sl-lang', { hasText: 'JavaScript' }).waitFor()
    assert.equal(await pre.textContent(), source)
  })

  for (const top of ['theme', 'language']) {
    await t.test(top + ' Esc closes only one layer and restores focus', async () => {
      await open()
      const trigger = top === 'theme' ? palette : language
      const lower = top === 'theme' ? '.sl-find' : '.sl-goto'
      await page.locator('.sl-code span').filter({ hasText: '{' }).first().evaluate(span => {
        const range = new Range()
        const pos = span.textContent.indexOf('{')
        range.setStart(span.firstChild, pos)
        range.setEnd(span.firstChild, pos + 1)
        const rect = range.getBoundingClientRect()
        span.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: rect.x + 2, clientY: rect.y + 6 }))
      })
      const pair = () => page.evaluate(() => CSS.highlights.has('sl-pair'))
      assert.ok(await pair())
      if (top === 'theme') await search()
      else await press('Control+g')
      await trigger.click()
      await press('ArrowDown')
      await press('Escape')
      assert.equal(await trigger.evaluate(n => n === document.activeElement), true)
      assert.equal(await page.locator(lower).getAttribute('aria-expanded'), 'true')
      if (top === 'theme') assert.ok(await page.evaluate(() => CSS.highlights.has('sl-current')))
      assert.ok(await pair())
      await press('Escape')
      assert.ok(await page.locator(lower).evaluate(n => n === document.activeElement))
      assert.equal(await page.locator('.sl-navigation:visible').count(), 0)
      assert.ok(await pair())
      await press('Escape')
      assert.equal(await pair(), false)
    })
  }

  await t.test('Shift+Tab to language trigger keeps Escape scoped to the picker', async () => {
    await open()
    await press('Control+g')
    await language.click()
    await press('Shift+Tab')
    assert.ok(await language.evaluate(n => n === document.activeElement))
    await press('Escape')
    assert.equal(await language.getAttribute('aria-expanded'), 'false')
    assert.ok(await page.getByLabel('行号', { exact: true }).isVisible())
  })

  await t.test('navigation does not look up buttons by translated copy', async () => {
    await open()
    const wrap = page.getByRole('button', { name: '自动换行' })
    await pre.evaluate(n => n.scrollTop = 520)
    await wrap.evaluate(n => { n.ariaLabel = 'Wrap lines'; n.title = 'Wrap lines' })
    await page.getByRole('button', { name: 'Wrap lines' }).click()
    assert.equal(await pre.evaluate(n => n.scrollTop), 0)
    const code = await readFile('src/navigation.ts', 'utf8')
    assert.equal(/querySelector[^\n]*\[(aria-label|title)=/.test(code), false)
  })

  await t.test('failed preference write keeps the last saved theme', async () => {
    await open()
    await palette.click()
    await page.locator('[value="github-dark"]').click()
    await page.locator('[data-theme="github-dark"]').waitFor()
    assert.equal(await isolated('chrome.storage.local.get("theme").then(v => v.theme)'), 'github-dark')
    await isolated('chrome.storage.local.set = async () => { throw new Error("test storage failure") }; true')
    const warning = page.waitForEvent('console', msg => msg.text().includes('could not save'))
    await palette.click()
    await page.locator('[value="github-light"]').click()
    await warning
    assert.equal(await isolated('chrome.storage.local.get("theme").then(v => v.theme)'), 'github-dark')
    assert.equal(await page.locator('#sourcelens').getAttribute('data-theme'), 'github-dark')
    await palette.click()
    assert.equal(await page.locator('#sl-themes [aria-checked=true]').getAttribute('value'), 'github-dark')
    await page.reload()
    await page.locator('[data-theme="github-dark"]').waitFor()
  })
})
