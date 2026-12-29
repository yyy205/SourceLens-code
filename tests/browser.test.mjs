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
  await t.test('packaged extension and toolbar icons', async () => {
    const manifest = JSON.parse(await readFile(join(dist, 'manifest.json'), 'utf8'))
    for (const size of [16, 32, 48, 128]) {
      const icon = 'icons/icon' + size + '.png'
      assert.equal(manifest.icons[size], icon)
      if (size <= 48) assert.equal(manifest.action.default_icon[size], icon)
      const png = await readFile(join(dist, icon))
      assert.deepEqual(png, await readFile(join('public', icon)))
      const image = await page.evaluate(async base64 => {
        const img = new Image()
        img.src = 'data:image/png;base64,' + base64
        await img.decode()
        const ctx = document.createElement('canvas').getContext('2d')
        ctx.drawImage(img, 0, 0)
        const alpha = point => ctx.getImageData(point, point, 1, 1).data[3]
        return [img.naturalWidth, img.naturalHeight, alpha(0), alpha(img.width / 2)]
      }, png.toString('base64'))
      assert.deepEqual(image, [size, size, 0, 255])
    }
  })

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
          .map(span => getComputedStyle(span).color).filter(Boolean)).size))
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

  page.setDefaultTimeout(3500)
  const root = page.locator('#sourcelens')
  const picker = page.getByRole('button', { name: '选择主题' })
  const item = id => page.locator('#sl-themes button[value="' + id + '"]')
  const current = id => page.locator('#sourcelens[data-theme="' + id + '"]').waitFor()
  const choose = async id => {
    await picker.click()
    await item(id).click()
    await page.mouse.move(1, 1)
  }

  await t.test('theme preview, cancellation and reading position', async () => {
    await current('dark-plus')
    const pre = page.locator('#sourcelens pre')
    const top = await pre.evaluate(n => n.scrollTop)
    await picker.click()
    assert.equal(await item('dark-plus').getAttribute('aria-checked'), 'true')
    await page.getByText('浅色', { exact: true }).click()
    await item('github-light').hover()
    await current('github-light')
    await page.keyboard.press('Escape')
    await current('dark-plus')
    await picker.click()
    await item('tokyo-night').hover()
    await current('tokyo-night')
    await page.mouse.click(12, 180)
    await current('dark-plus')
    await choose('catppuccin-mocha')
    await current('catppuccin-mocha')
    assert.equal(await pre.evaluate(n => n.scrollTop), top)
    assert.equal(await page.getByRole('button', { name: '自动换行' }).getAttribute('aria-pressed'), 'true')
    await page.reload()
    await current('catppuccin-mocha')
  })

  await t.test('six palettes on the same Vue document', async () => {
    await page.setViewportSize({ width: 1080, height: 620 })
    await page.goto(pathToFileURL(resolve('tests/Example.vue')).href)
    await current('catppuccin-mocha')
    const original = await page.locator('.sl-code').first().elementHandle()
    const brand = root.locator('.sl-brand')
    const logo = brand.locator('svg')
    assert.equal(await brand.innerText(), 'SourceLens')
    assert.equal(await logo.getAttribute('aria-hidden'), 'true')
    assert.equal(await brand.evaluate(n => getComputedStyle(n).gap), '8px')
    const backgrounds = new Set()
    const bars = new Set()
    const palettes = new Set()
    for (const id of ['dark-plus', 'github-dark', 'tokyo-night', 'catppuccin-mocha', 'github-light', 'solarized-light']) {
      await choose(id)
      await current(id)
      assert.equal(await root.locator('pre').textContent(), samples.vue)
      assert.ok(await original.evaluate(node => node.isConnected))
      const { width, height } = await logo.boundingBox()
      assert.deepEqual([width, height], [24, 24])
      const fills = await logo.locator('path').evaluateAll(paths => paths.map(p => getComputedStyle(p).fill))
      assert.deepEqual(fills, id.endsWith('-light')
        ? ['rgb(11, 21, 67)', 'rgb(64, 45, 221)']
        : ['rgb(224, 230, 255)', 'rgb(136, 120, 255)'], id)
      backgrounds.add(await root.evaluate(n => getComputedStyle(n).backgroundColor))
      bars.add(await root.locator('header').evaluate(n => getComputedStyle(n).backgroundColor))
      const colors = await root.locator('.sl-code span').evaluateAll(nodes =>
        nodes.map(n => getComputedStyle(n).color))
      assert.ok(new Set(colors).size >= 4, id)
      palettes.add(colors.join())
      if (process.env.SL_THEMES) {
        await page.screenshot({ path: join(process.env.SL_THEMES, id + '.png'), fullPage: true })
      }
    }
    assert.deepEqual([backgrounds.size, bars.size, palettes.size], [6, 6, 6])
  })

  await t.test('branding leaves room for the toolbar with all controls visible', async () => {
    await page.goto(pathToFileURL(resolve('tests/Example.vue')).href + '#L5')
    await root.locator('.sl-link').waitFor()
    const bar = root.locator('header')
    for (const width of [320, 360, 480, 650, 651, 720, 1080]) {
      await page.setViewportSize({ width, height: 620 })
      assert.equal((await bar.boundingBox()).height, 48)
      assert.equal(await bar.evaluate(n => n.scrollWidth), width)
      assert.equal(await bar.locator('.sl-brand').isVisible(), width > 650)
      if (width > 650) assert.ok(await bar.locator('.sl-lang').evaluate(n => n.scrollWidth <= n.clientWidth))
    }
  })

  await t.test('keyboard navigation and persistent system mode', async () => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await current('solarized-light')
    await picker.click()
    await page.keyboard.press('Home')
    await page.keyboard.press('ArrowDown')
    await current('dark-plus')
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('Enter')
    await current('github-dark')
    await page.emulateMedia({ colorScheme: 'light' })
    await current('github-light')
    await page.reload()
    await current('github-light')
    await page.emulateMedia({ colorScheme: 'dark' })
    await current('github-dark')
    assert.equal(await root.locator('pre').textContent(), samples.vue)
  })
})
