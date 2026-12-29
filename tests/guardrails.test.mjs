import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

test('SourceLens performance guardrails', async t => {
  const dist = resolve('dist')
  const browser = await chromium.launchPersistentContext('', {
    channel: 'chromium', args: ['--disable-extensions-except=' + dist, '--load-extension=' + dist],
  })
  const dir = await mkdtemp(join(tmpdir(), 'sl-limits-'))
  t.after(async () => {
    await browser.close()
    await rm(dir, { recursive: true, force: true })
  })
  const page = await browser.newPage()
  const session = await browser.newCDPSession(page)
  const grammars = []
  await session.send('Network.enable')
  session.on('Network.requestWillBeSent', ({ request }) => {
    if (request.url.startsWith('chrome-extension://') && request.url.includes('/languages/')) {
      grammars.push(request.url)
    }
  })
  const pre = page.locator('pre')
  let id = 0
  async function open(source, mode, ext = 'js') {
    const path = join(dir, ++id + '.' + ext)
    await writeFile(path, source)
    grammars.length = 0
    await page.goto(pathToFileURL(path).href)
    if (mode === 'native') {
      await page.waitForLoadState('networkidle')
      assert.deepEqual(grammars, [])
      assert.equal(await page.locator('#sourcelens, pre *').count(), 0)
      assert.ok(await pre.evaluate(n => n.childNodes.length < 100))
      assert.ok(await page.evaluate(() => document.body.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'f', ctrlKey: true, bubbles: true, cancelable: true })
      )))
    } else {
      await page.locator('#sourcelens[data-mode="' + mode + '"] pre').waitFor()
    }
    assert.ok(await pre.textContent() === source, 'source changed in ' + mode + ' mode')
  }

  await t.test('inclusive character, line count and longest line budgets', async () => {
    const chars = n => ('//' + 'x'.repeat(97) + '\n').repeat(Math.ceil(n / 100)).slice(0, n)
    const lines = n => '//\n'.repeat(n - 1) + '//'
    const single = n => '//' + 'x'.repeat(n - 2)
    for (const [sample, full, light] of [[chars, 40000, 80000], [lines, 1500, 12000], [single, 2048, 8192]]) {
      await open(sample(full), 'full')
      await open(sample(full + 1), 'light')
      await open(sample(light), 'light')
      await open(sample(light + 1), 'native')
    }
  })

  await t.test('protected files keep the browser text without loading syntax or building rows', async () => {
    await open('const x = 1;\n'.repeat(49999) + '// end', 'native')
    await open('a("x");'.repeat(300000), 'native')
    await open(JSON.stringify(Array(20000).fill({ x: 1 }), null, 2), 'native', 'json')
  })

  await t.test('light mode keeps highlighted source and six themes without structural features', async () => {
    const source = 'function example() {\n  return 42\n}\n' + '//\n'.repeat(1500)
    await open(source, 'light')
    assert.ok(grammars.some(url => url.endsWith('/javascript.json')))
    assert.equal(await pre.locator('.sl-toggle').count(), 0)
    const token = pre.locator('.sl-code span[style]').first()
    const original = await pre.elementHandle()
    const colors = new Set()
    for (const theme of ['github-dark', 'github-light', 'tokyo-night', 'catppuccin-mocha', 'solarized-light', 'dark-plus']) {
      await page.locator('.sl-palette').click()
      await page.locator('#sl-themes [value="' + theme + '"]').click()
      await page.locator('#sourcelens[data-theme="' + theme + '"]').waitFor()
      colors.add(await token.evaluate(n => getComputedStyle(n).color))
      assert.ok(await original.evaluate(n => n.isConnected))
      assert.equal(await pre.textContent(), source)
    }
    assert.ok(colors.size > 1)
  })

  await t.test('search distinguishes an exact limit from overflow and cycles within the capped ranges', async () => {
    const source = ('x'.repeat(100) + '\n').repeat(600) + 'y'.repeat(5000) + ' needle'
    await open(source, 'light', 'unknown')
    await page.keyboard.press('Control+f')
    const input = page.getByLabel('在源码中查找')
    const status = text => page.getByText(text, { exact: true }).waitFor()
    const size = () => page.evaluate(() => CSS.highlights.get('sl-matches').size)
    await input.fill('x')
    const overflow = ' / 5000+ 个匹配结果，仅展示前 5000 个'
    await status('1' + overflow)
    assert.equal(await size(), 5000)
    await input.press('Shift+Enter')
    await status('5000' + overflow)
    assert.equal(await page.evaluate(() => [...CSS.highlights.get('sl-current')][0]
      .startContainer.parentElement.closest('.sl-line').dataset.number), '50')
    await input.press('Enter')
    await status('1' + overflow)
    // If the worker scans beyond the cap, the trailing run of y's triggers its regex timeout.
    await page.getByRole('button', { name: '正则表达式' }).click()
    await input.fill('x|(y+)+!')
    await status('1' + overflow)
    assert.equal(await size(), 5000)
    await input.fill('y')
    await status('1 / 5000')
    assert.equal(await size(), 5000)
    await input.fill('x')
    await input.fill('needle')
    await status('1 / 1')
    assert.equal(await size(), 1)
    assert.equal(await pre.textContent(), source)
  })
})
