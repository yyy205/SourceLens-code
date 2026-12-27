import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

const vue = `<template>
  <section class="summary">
    <h2>{{ title }}</h2>
    <ul>
      <li v-for="item in items" :key="item.id">
        {{ item.name }}
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
const title = 'SourceLens'
const items = [
  { id: 1, name: 'Search' },
  { id: 2, name: 'Navigation' },
]
</script>

<style lang="less">
.summary {
  color: #4080ff;
  ul {
    margin: 0;
  }
}
</style>`

const js = `const application = 'SourceLens'
const app = createApp(application)
const $curl = app.client
const _app = app.config
const App = app.name

function createApp(name) {
  const config = {
    name,
    retries: 3,
  }

  function load(path) {
    if (path) {
      return request(path, config)
    }
    return null
  }

  return { name, config, client: load }
}

const items = [
  $curl('/summary'),
  $curl('/details'),
]
app.render(items)`

test('SourceLens code structure', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'sl-structure-'))
  const dist = resolve('dist')
  const browser = await chromium.launchPersistentContext('', {
    channel: 'chromium', args: ['--disable-extensions-except=' + dist, '--load-extension=' + dist],
    viewport: { width: 1024, height: 760 },
  })
  t.after(async () => {
    await browser.close()
    await rm(dir, { recursive: true, force: true })
  })
  const page = await browser.newPage()
  page.setDefaultTimeout(2500)
  const pre = page.locator('#sourcelens pre')
  const row = n => pre.locator('[data-number="' + n + '"]')
  const toggle = n => row(n).locator('.sl-toggle')
  const button = name => page.getByRole('button', { name, exact: true })
  const folds = () => pre.locator('.sl-toggle').evaluateAll(nodes => nodes.map(n => +n.parentElement.dataset.number))
  const marked = key => page.evaluate(k => [...(CSS.highlights.get(k) ?? [])].map(r => r.toString()), key)
  async function open(file, source) {
    const path = join(dir, file)
    await writeFile(path, source)
    await page.goto(pathToFileURL(path).href)
    await pre.waitFor()
    assert.equal(await pre.textContent(), source)
  }
  async function shot(name) {
    if (!process.env.SL_STRUCTURE) return
    await page.mouse.move(1, 1)
    await page.screenshot({ path: join(process.env.SL_STRUCTURE, name + '.png') })
  }
  async function hit(n, text, double = false, occurrence = 0) {
    const point = await row(n).locator('.sl-code').evaluate((code, [text, occurrence]) => {
      let at = -1
      do { at = code.textContent.indexOf(text, at + 1) } while (occurrence-- > 0)
      if (at < 0) throw new Error('Missing token ' + text)
      for (const span of code.children) {
        if (span.textContent.length > at) {
          const r = new Range()
          r.setStart(span.firstChild, at)
          r.setEnd(span.firstChild, at + 1)
          const rect = r.getBoundingClientRect()
          return [rect.x + rect.width * 0.35, rect.y + rect.height / 2]
        }
        at -= span.textContent.length
      }
    }, [text, occurrence])
    if (double) await page.mouse.dblclick(...point)
    else await page.mouse.click(...point)
  }

  await t.test('Vue blocks, elements, keyboard, ellipsis and theme', async () => {
    await open('Summary.vue', vue)
    assert.deepEqual(await folds(), [1, 2, 4, 5, 12, 14, 20, 21, 23])
    await toggle(4).press('Enter')
    await toggle(12).click()
    await toggle(23).click()
    assert.equal(await row(6).isVisible(), false)
    await shot('vue')
    await button('选择主题').click()
    await page.locator('button[value="github-light"]').click()
    assert.equal(await row(6).isVisible(), false)
    await row(4).locator('.sl-more').click()
    assert.equal(await row(6).isVisible(), true)
    await button('全部折叠').click()
    for (const n of [2, 13, 21]) assert.equal(await row(n).isVisible(), false)
    await button('全部展开').click()
    assert.equal(await pre.locator('[hidden]').count(), 0)
    await button('选择主题').click()
    await page.locator('button[value="dark-plus"]').click()
  })

  await t.test('nested JS, folding state, clipboard and navigation', async () => {
    await open('client.js', js)
    assert.deepEqual(await folds(), [7, 8, 13, 14, 23])
    await toggle(8).click()
    await toggle(14).click()
    await toggle(7).click()
    await toggle(7).click()
    assert.equal(await row(15).isVisible(), false)
    await shot('functions')
    await button('全部折叠').click()
    await browser.grantPermissions(['clipboard-read', 'clipboard-write'])
    await button('复制全部源码').click()
    await button('已复制').waitFor()
    assert.equal((await page.evaluate(() => navigator.clipboard.readText())).replaceAll('\r\n', '\n'), js)
    await page.keyboard.press('Control+f')
    await page.getByLabel('在源码中查找').fill('request(path')
    await row(15).waitFor()
    assert.equal(await row(10).isVisible(), false)
    assert.deepEqual(await marked('sl-current'), ['request(path'])
    await page.keyboard.press('Escape')
    await button('全部折叠').click()
    await page.keyboard.press('Control+g')
    await page.getByLabel('行号', { exact: true }).fill('10')
    await page.keyboard.press('Enter')
    await row(10).waitFor()
    await button('全部折叠').click()
    await page.evaluate(() => location.hash = 'L9-L17')
    await row(15).waitFor()
    assert.equal(await row(24).isVisible(), false)
    await button('自动换行').click()
    assert.equal(await row(24).isVisible(), false)
    assert.equal(await pre.textContent(), js)
  })

  await t.test('identifiers, bracket pairs and active guide', async () => {
    await open('client.ts', js)
    await hit(2, 'app', true)
    assert.deepEqual(await marked('sl-word'), ['app'])
    assert.deepEqual(await marked('sl-words'), Array(4).fill('app'))
    await shot('identifiers')
    await hit(3, '$curl', true)
    assert.deepEqual(await marked('sl-words'), ['$curl', '$curl'])
    await page.keyboard.press('Escape')
    assert.deepEqual(await marked('sl-word'), [])
    assert.equal(await page.evaluate(() => getSelection().toString()), '')
    await hit(4, '_app', true)
    assert.deepEqual(await marked('sl-word'), ['_app'])
    await hit(7, '{')
    assert.deepEqual(await marked('sl-pair'), ['{', '}'])
    assert.deepEqual(await marked('sl-words'), [])
    await hit(13, '{')
    await shot('brackets')
    await hit(15, '(')
    assert.deepEqual(await marked('sl-pair'), ['(', ')'])
    assert.equal(await row(15).evaluate(n => n.style.getPropertyValue('--active-guide')), '4ch')
    await hit(26, ']')
    assert.deepEqual(await marked('sl-pair'), [']', '['])
  })

  await t.test('non-structural punctuation and language switch', async () => {
    await open('literal.js', 'function test() {\n  const s = "{(" // }\n  /* } */\n  const pattern = /[{}]/\n  return ([1, 2])\n}\n)')
    assert.deepEqual(await folds(), [1])
    for (const [line, char] of [[2, '{'], [2, '}'], [3, '}'], [4, '{'], [7, ')']]) {
      await hit(line, char)
      assert.deepEqual(await marked('sl-pair'), [])
    }
    await hit(5, '[')
    assert.deepEqual(await marked('sl-pair'), ['[', ']'])
    await toggle(1).click()
    await button('选择语言').click()
    await page.getByRole('option', { name: 'Plain Text', exact: true }).click()
    await page.locator('.sl-lang', { hasText: 'Plain Text' }).waitFor()
    assert.deepEqual(await folds(), [])
    assert.equal(await row(3).isVisible(), true)
    await button('选择语言').click()
    await page.getByRole('option', { name: /自动识别/ }).click()
    await toggle(1).waitFor()
  })

  await t.test('plain text words without speculative folding', async () => {
    await open('snippet.unknown', 'app {\n  app application\n}')
    assert.deepEqual(await folds(), [])
    await hit(2, 'app', true)
    assert.deepEqual(await marked('sl-words'), ['app'])
  })

  await t.test('budget fallback retains search and source', async () => {
    const source = 'function run() {\n' + '\n'.repeat(10000) + 'return 42\n}'
    await open('large.js', source)
    assert.deepEqual(await folds(), [])
    await page.keyboard.press('Control+f')
    await page.getByLabel('在源码中查找').fill('return 42')
    await page.locator('.sl-navigation output', { hasText: '1 / 1' }).waitFor()
    assert.equal(await pre.textContent(), source)
  })

  for (const [file, source, expected] of [
    ['data.json', '{\n  "items": [\n    {\n      "key": "}"\n    }\n  ]\n}', [1, 2, 3]],
    ['demo.py', 'def hello():\n    if True:\n        return "{"\n    return None\nprint(hello())', [1, 2]],
    ...['css', 'less', 'scss'].map(ext => ['style.' + ext, '.box {\n  color: red;\n}', [1]]),
  ]) {
    await t.test(file, async () => {
      await open(file, source)
      assert.deepEqual(await folds(), expected)
      await toggle(1).click()
      assert.equal(await row(3).isVisible(), false)
      await toggle(1).press('Space')
      assert.equal(await row(3).isVisible(), true)
      assert.equal(await pre.textContent(), source)
    })
  }
})
