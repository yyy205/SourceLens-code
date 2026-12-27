import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

test('SourceLens unpacked extension', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'sourcelens-'))
  const dist = resolve('dist')
  const browser = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    args: ['--disable-extensions-except=' + dist, '--load-extension=' + dist],
  })
  t.after(async () => {
    await browser.close()
    await rm(dir, { recursive: true, force: true })
  })
  const page = await browser.newPage()
  page.on('console', msg => console.log(msg.text()))
  const samples = {
    js: 'const text = "<img src=x>"',
    ts: 'const count: number = 42',
    jsx: 'const el = <div>Hello</div>',
    tsx: 'const el: JSX.Element = <div>Hello</div>',
    json: '{"key": true}',
    css: 'body { color: red; }',
    less: '@color: red; body { color: @color; }',
    vue: (await readFile('tests/Example.vue', 'utf8')).replaceAll('\r\n', '\n'),
    html: '<pre>const note = 1</pre>',
    txt: 'const note = 1',
  }
  for (const [ext, source] of Object.entries(samples)) {
    await t.test(ext, async () => {
      const path = join(dir, 'example.' + ext)
      await writeFile(path, source)
      await page.goto(pathToFileURL(path).href)
      const reader = page.locator('pre[data-sourcelens-reader]')
      if (['html', 'txt'].includes(ext)) {
        assert.equal(await reader.count(), 0)
        return
      }
      await reader.waitFor({ timeout: 800 })
      assert.equal(await reader.textContent(), source)
      const lines = await reader.evaluate(pre => {
        const colors = [[]]
        for (const node of pre.childNodes) {
          if (node.nodeType === 3) colors.push([])
          else if (node.textContent.trim()) colors.at(-1).push(node.style.color)
        }
        return colors.map(line => new Set(line.filter(Boolean)).size)
      })
      for (const i of ext === 'vue' ? [1, 5, 9, 11] : [0]) {
        assert.ok(lines[i] >= 2, 'line color counts ' + lines)
      }
    })
  }
})
