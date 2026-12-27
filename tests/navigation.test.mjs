import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

test('SourceLens search and navigation', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'sl-nav-'))
  const dist = resolve('dist')
  const browser = await chromium.launchPersistentContext('', {
    channel: 'chromium', args: ['--disable-extensions-except=' + dist, '--load-extension=' + dist],
    viewport: { width: 1080, height: 620 },
  })
  t.after(async () => {
    await browser.close()
    await rm(dir, { recursive: true, force: true })
  })
  const page = await browser.newPage()
  page.setDefaultTimeout(4000)
  const path = join(dir, '示例 文件 #1.ts')
  const source = [
    '// 中文搜索 · 中文',
    'const value = 10',
    'const Value = value + 1',
    'const values = [value, Value]',
    '', '// ' + 'a'.repeat(400) + '!',
    ...Array.from({ length: 100 }, (_, i) => 'export const item' + i + ' = ' + i),
  ].join('\n')
  await writeFile(path, source)
  const url = pathToFileURL(path).href
  const pre = page.locator('#sourcelens pre')
  const button = name => page.getByRole('button', { name, exact: true })
  const press = key => page.keyboard.press(key)
  const find = page.getByLabel('在源码中查找')
  const jump = page.getByLabel('行号', { exact: true })
  const status = text => page.locator('.sl-navigation:visible output').filter({ hasText: text }).waitFor()
  const query = async (term, expected) => {
    await find.fill(term)
    await status(expected)
  }
  const ranges = () => page.evaluate(() => [...CSS.highlights.get('sl-matches')].map(r => r.toString()))
  const selected = async (from, to = from) => {
    await page.waitForFunction(([a, b]) => {
      const lines = document.querySelectorAll('.sl-selected')
      return lines.length === b - a + 1 && Number(lines[0]?.dataset.number) === a
    }, [from, to])
  }
  const visible = async n => {
    const rect = await pre.locator('.sl-line').nth(n - 1).boundingBox()
    assert.ok(rect.y >= 48 && rect.y < 620, 'line ' + n + ' at ' + rect.y)
  }
  await page.goto(url)
  await pre.waitFor()
  const first = await pre.locator('.sl-code').first().elementHandle()

  await t.test('source-only matching, case, whole word and cross-token ranges', async () => {
    await press('Control+f')
    await query('中文', '1 / 2')
    assert.deepEqual(await ranges(), ['中文', '中文'])
    await query('SourceLens', '无结果')
    await query('value', '1 / 6')
    await button('区分大小写').click()
    await status('1 / 4')
    await button('全字匹配').click()
    await status('1 / 3')
    await button('全字匹配').click()
    await button('区分大小写').click()
    await query('const value = 10', '1 / 1')
    assert.deepEqual(await ranges(), ['const value = 10'])
    assert.ok(await page.evaluate(() => {
      const [r] = CSS.highlights.get('sl-current')
      return r.startContainer !== r.endContainer
    }))
    await query('中文', '1 / 2')
    await press('Shift+Enter')
    await status('2 / 2')
    await press('Enter')
    await status('1 / 2')
  })

  await t.test('regex, zero length, timeout and recovery', async () => {
    await button('正则表达式').click()
    await query('item[0-9]+', '1 / 100')
    await query('[', '无效正则')
    await query('(?=value)', '无结果')
    await query('(a+)+$', '搜索超时')
    await query('中文', '1 / 2')
    await press('Escape')
    assert.equal(await page.evaluate(() => CSS.highlights.size), 0)
    assert.equal(await pre.textContent(), source)
    assert.ok(await first.evaluate(n => n.isConnected))
  })

  await t.test('jump validation, cancellation and wrapped logical rows', async () => {
    await press('Control+g')
    await jump.fill('9999')
    await press('Enter')
    await status('请输入')
    await press('Escape')
    assert.equal(await jump.isVisible(), false)
    await button('跳转到行').click()
    await jump.fill('79')
    await press('Enter')
    assert.equal(await page.locator('.sl-jump').getAttribute('data-number'), '79')
    await visible(79)
    await button('自动换行').click()
    await visible(79)
  })

  await t.test('hash initialization, selection, local URL and history', async () => {
    await page.goto(url + '#L45-L49')
    await page.reload()
    await selected(45, 49)
    await visible(45)
    const clickLine = (n, modifiers = []) => pre.locator('.sl-line').nth(n - 1)
      .click({ position: { x: 30, y: 10 }, modifiers })
    await clickLine(46)
    await selected(46)
    assert.equal(page.url(), url + '#L46')
    await clickLine(51, ['Shift'])
    await selected(46, 51)
    assert.equal(page.url(), url + '#L46-L51')
    await browser.grantPermissions(['clipboard-read', 'clipboard-write'])
    await button('复制行链接').click()
    await button('已复制行链接').waitFor()
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), url + '#L46-L51')
    await page.goBack()
    await selected(46)
    await page.goForward()
    await selected(46, 51)
    await page.evaluate(() => location.hash = 'L30-L99')
    await selected(30, 99)
    await visible(30)
    await button('自动换行').click()
    await visible(30)
    for (const hash of ['L0', 'L3-L2', 'L999', 'invalid']) {
      await page.evaluate(hash => new Promise(resolve => {
        window.addEventListener('hashchange', () => resolve(), { once: true })
        location.hash = hash
      }), hash)
      assert.equal(await page.locator('.sl-selected').count(), 0)
    }
  })

  await t.test('large match sets, overlay avoidance and cancellation', async () => {
    const large = join(dir, 'large.ts')
    await writeFile(large, '// ' + ' '.repeat(77) + 'needle\n' + '// xy\n'.repeat(4100))
    await page.goto(pathToFileURL(large).href)
    await pre.waitFor()
    await press('Meta+f')
    await query('needle', '1 / 1')
    assert.ok((await find.boundingBox()).y > 300)
    await query('xy', '1 / 4100')
    await press('Shift+Enter')
    await status('4100 / 4100')
    await visible(4101)
    await press('Escape')
    await press('Meta+g')
    await jump.fill('1')
    await press('Enter')
    await visible(1)
  })

  await t.test('theme-aware highlights and screenshots', async () => {
    const example = pathToFileURL(resolve('tests/Example.vue')).href
    await page.goto(example)
    const shot = async name => {
      if (!process.env.SL_NAV) return
      await page.mouse.move(1, 1)
      await page.screenshot({ path: join(process.env.SL_NAV, name + '.png') })
    }
    await button('搜索源码').click()
    await query('greeting', '1 / 2')
    await shot('search')
    const color = () => pre.locator('.sl-code span').first().evaluate(n =>
      getComputedStyle(n, '::highlight(sl-current)').backgroundColor)
    const dark = await color()
    await button('选择主题').click()
    await page.locator('button[value="github-light"]').click()
    assert.notEqual(await color(), dark)
    assert.deepEqual(await ranges(), ['greeting', 'greeting'])
    await press('Escape')
    await button('选择主题').click()
    await page.locator('button[value="dark-plus"]').click()
    await press('Control+g')
    await jump.fill('10')
    await press('Enter')
    await page.locator('.sl-jump').waitFor()
    await shot('jump')
    await page.goto(example + '#L5-L7')
    await selected(5, 7)
    await shot('selection')
  })
})
