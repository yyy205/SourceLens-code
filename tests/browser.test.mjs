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
      const rows = reader.locator('.sl-line')
      assert.deepEqual(await rows.allTextContents(), source.split('\n'))
      const lines = await rows.evaluateAll(nodes => nodes.map(row =>
        new Set([...row.querySelectorAll('.sl-code span')]
          .filter(span => span.textContent.trim())
          .map(span => span.style.color).filter(Boolean)).size))
      for (const i of ext === 'vue' ? [1, 5, 9, 11] : [0]) {
        assert.ok(lines[i] >= 2, 'line color counts ' + lines)
      }
    })
  }

  await t.test('Example.vue toolbar and full page', async () => {
    await page.setViewportSize({ width: 1080, height: 620 })
    await page.goto(pathToFileURL(resolve('tests/Example.vue')).href)
    await page.locator('.sl-file').waitFor({ timeout: 3000 })
    assert.equal(await page.locator('.sl-file').textContent(), 'Example.vue')
    assert.equal(await page.locator('.sl-lang').textContent(), 'Vue')
    assert.equal(await page.locator('.sl-count').textContent(), samples.vue.split('\n').length + ' 行')
    if (process.env.SL_SCREENSHOT) {
      await page.screenshot({ path: process.env.SL_SCREENSHOT, fullPage: true })
    }
    await page.getByRole('button', { name: '全屏阅读' }).click()
    await page.getByRole('button', { name: '退出全屏' }).click({ timeout: 3000 })
    await page.waitForFunction(() => !document.fullscreenElement)
  })

  await t.test('logical lines, wrapping, scrolling and clipboard', async () => {
    const source = ['  // ' + 'x'.repeat(160), '', '\t  const a = 1;  ', '   ',
      ...Array(100).fill('// text'), ''].join('\n')
    const path = join(dir, 'long file.js')
    await writeFile(path, source)
    await page.setViewportSize({ width: 360, height: 400 })
    await page.goto(pathToFileURL(path).href)
    const pre = page.locator('#sourcelens pre')
    const rows = pre.locator('.sl-line')
    const wrap = page.getByRole('button', { name: '自动换行' })
    await wrap.waitFor({ timeout: 3000 })
    const checkLines = async () => {
      assert.equal(await pre.textContent(), source)
      assert.deepEqual(await rows.allTextContents(), source.split('\n'))
      assert.deepEqual(await rows.evaluateAll(nodes => nodes.map(n => n.dataset.number)),
        source.split('\n').map((_, i) => String(i + 1)))
      assert.equal(await rows.first().evaluate(n => getComputedStyle(n, '::before').userSelect), 'none')
    }
    await checkLines()
    assert.ok(await pre.evaluate(n => n.scrollWidth > n.clientWidth))
    assert.equal((await rows.first().boundingBox()).height, 24)
    await pre.evaluate(n => n.scrollLeft = n.scrollWidth)
    assert.ok(await pre.evaluate(n => n.scrollLeft > 0))
    await page.mouse.move(300, 100)
    assert.ok(await rows.nth(1).evaluate(n => n.matches(':hover')))
    await wrap.click()
    await checkLines()
    assert.ok((await rows.first().boundingBox()).height > 24)
    assert.equal(await pre.evaluate(n => n.scrollWidth), (await pre.boundingBox()).width)
    assert.equal((await rows.nth(1).boundingBox()).height, 24)
    await pre.evaluate(n => n.scrollTop = n.scrollHeight)
    assert.ok(await pre.evaluate(n => n.scrollTop > 0))
    assert.equal((await page.locator('header').boundingBox()).y, 0)
    await browser.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.getByRole('button', { name: '复制全部源码' }).click()
    await page.getByRole('button', { name: '已复制' }).waitFor({ timeout: 2000 })
    const copied = await page.evaluate(() => navigator.clipboard.readText())
    assert.equal(copied.replaceAll('\r\n', '\n'), source)
  })
})
