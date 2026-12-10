import { test, expect, type Page } from '@playwright/test'
import { chooseAction, simulate } from '../tests/expedition'
import type { Game } from '../src/game/engine'
import { REGIONS } from '../src/game/data'
import { SAVE_KEY } from '../src/game/save'

const read = (page: Page): Promise<Game> =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), SAVE_KEY)
async function setSeed(page: Page, seed: string) {
  await page.getByRole('button', { name: '远征设置' }).click()
  await page.getByLabel('新远征种子').fill(seed)
  await page.getByRole('button', { name: '开启新远征' }).click()
  await page.getByRole('button', { name: '确认替换并启程' }).click()
  await expect.poll(async () => (await read(page)).seed).toBe(seed)
}
async function playOrSwap(
  page: Page,
  g: Game,
  a: { type: 'play' | 'swap'; ids: number[] },
) {
  for (const id of a.ids)
    await page
      .locator('.hand .playing-card')
      .nth(g.battle!.hand.indexOf(id))
      .click()
  await page
    .getByRole('button', {
      name: a.type === 'play' ? '打出手牌' : /^换牌 · 剩/,
      exact: true,
    })
    .click()
}
test('公开入口从新开局打通五境，战中刷新可继续', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  await page.goto('./')
  await expect(page.getByRole('heading', { name: '远征地图' })).toBeVisible()
  const seed = Array.from({ length: 32 }, (_, i) => 'atlas-' + i).find(
    (s) => simulate(s).phase === 'won',
  )!
  await setSeed(page, seed)
  let reloaded = false,
    packs = 0
  for (let turn = 0; turn < 300; turn++) {
    const g = await read(page)
    if (g.phase === 'won') break
    if (g.phase === 'battle' && !reloaded) {
      await page.reload()
      await expect(
        page.getByRole('heading', { name: '牌桌交锋' }),
      ).toBeVisible()
      expect(await read(page)).toEqual(g)
      reloaded = true
    }
    const a = chooseAction(g)
    if (a.type === 'enter') {
      const name = REGIONS[g.region].sites[a.node]
      await page
        .getByRole('button', { name: new RegExp('^' + name + ' ·') })
        .click()
      await page
        .getByRole('button', { name: '前往' + name, exact: true })
        .click()
    } else if (a.type === 'swap' || a.type === 'play') {
      await playOrSwap(page, g, a)
    } else if (a.type === 'buy')
      await page
        .locator('.offer')
        .nth(a.index)
        .getByRole('button', { name: /招募/ })
        .click()
    else if (a.type === 'refresh')
      await page.getByRole('button', { name: /D 牌刷新/ }).click()
    else if (a.type === 'leave')
      await page.getByRole('button', { name: /离开酒馆|离开营地/ }).click()
    else if (a.type === 'claim')
      await page.getByRole('button', { name: /^领取金币/ }).click()
    else if (a.type === 'pack') {
      await page.getByRole('button', { name: '收下卡包' }).nth(a.index).click()
      packs++
    } else throw new Error('Unexpected strategy action')
    await expect
      .poll(async () => JSON.stringify(await read(page)))
      .not.toBe(JSON.stringify(g))
  }
  await expect(page.getByRole('heading', { name: '五境归航' })).toBeVisible()
  expect(packs).toBe(5)
  expect((await read(page)).deck).toHaveLength(27)
  expect(errors).toEqual([])
})
test('手机布局、角色图鉴、资源解码与键盘操作', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('./')
  await expect(page.getByRole('button', { name: '前往金沙镇' })).toBeVisible()
  const overflow = () =>
    page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
  expect(await overflow()).toBe(false)
  await page.getByRole('button', { name: '伙伴', exact: true }).click()
  await page.getByRole('button', { name: '全部伙伴' }).click()
  await expect(page.locator('dialog .partner img')).toHaveCount(12)
  await page.getByRole('button', { name: '查看赏金猎人全身立绘' }).click()
  await expect(page.getByRole('img', { name: '赏金猎人全身动作' })).toHaveCSS(
    'object-fit',
    'contain',
  )
  await page.getByRole('button', { name: '关闭立绘' }).click()
  await page.keyboard.press('Escape')
  const bad = await page.evaluate(async () => {
    const names = [
      ...Array.from({ length: 12 }, (_, i) => 'ally-' + i),
      ...Array.from({ length: 5 }, (_, i) => 'boss-' + i),
      ...Array.from({ length: 5 }, (_, i) => 'realm-' + i),
      ...Array.from({ length: 5 }, (_, i) => 'thumb-' + i),
    ]
    const results = await Promise.all(
      names.map(async (name) => {
        const im = new Image()
        im.src = new URL('art/' + name + '.webp', document.baseURI).href
        try {
          await im.decode()
          return im.naturalWidth > 0 ? null : name
        } catch {
          return name
        }
      }),
    )
    return results.filter(Boolean)
  })
  expect(bad).toEqual([])
  await page.getByRole('button', { name: '前往金沙镇' }).press('Enter')
  await expect(page.locator('.hand .playing-card')).toHaveCount(6)
  await page.locator('.hand .playing-card').first().click()
  await expect(page.getByRole('button', { name: '打出手牌' })).toBeEnabled()
  expect(await overflow()).toBe(false)
})

test('失败结算可确认重开，原种子能够复现开局', async ({ page }) => {
  await page.goto('./')
  await setSeed(page, 'return-trip')
  await page.getByRole('button', { name: '前往金沙镇' }).click()
  const opening = await read(page)
  for (let i = 0; i < 4; i++) {
    await page.locator('.hand .playing-card').first().click()
    await page.getByRole('button', { name: '打出手牌' }).click()
  }
  await expect(page.getByRole('heading', { name: '远征止步' })).toBeVisible()
  await page.getByRole('button', { name: '再启远征' }).click()
  await page.getByRole('button', { name: '使用当前种子' }).click()
  await page.getByRole('button', { name: '开启新远征' }).click()
  await page.getByRole('button', { name: '确认替换并启程' }).click()
  await page.getByRole('button', { name: '前往金沙镇' }).click()
  expect(await read(page)).toEqual(opening)
})
test('金沙镇后可进白沙要塞，Boss 整手重抽刷新后仍只用一次', async ({
  page,
}) => {
  for (const route of ['fort', 'boss']) {
    await page.goto('./')
    await setSeed(page, 'atlas-0')
    await expect(
      page.getByRole('button', { name: '初始之地 · 当前位置', exact: true }),
    ).toHaveCount(1)
    await page.getByRole('button', { name: '前往金沙镇', exact: true }).click()
    for (let i = 0; i < 10; i++) {
      const g = await read(page)
      if (g.phase !== 'battle') break
      const a = chooseAction(g)
      if (a.type === 'play' || a.type === 'swap') await playOrSwap(page, g, a)
    }
    await page.getByRole('button', { name: '领取金币，返回地图' }).click()
    if (route === 'fort') {
      await page.getByRole('button', { name: /^白沙要塞 ·/ }).click()
      await page
        .getByRole('button', { name: '前往白沙要塞', exact: true })
        .click()
      expect((await read(page)).path).toEqual([0, 1])
      await expect(
        page.getByRole('heading', { name: '白沙要塞' }),
      ).toBeVisible()
    } else {
      await page.getByRole('button', { name: /^琥珀酒馆 ·/ }).click()
      await page.getByRole('button', { name: '前往琥珀酒馆' }).click()
      await page.getByRole('button', { name: '离开酒馆' }).click()
      await page.getByRole('button', { name: /^黑金城堡 ·/ }).click()
      await page.getByRole('button', { name: '前往黑金城堡' }).click()
      const before = (await read(page)).battle!
      await page.getByRole('button', { name: '免费重抽整手' }).click()
      await page.reload()
      const after = (await read(page)).battle!
      expect(after.swaps).toBe(before.swaps)
      expect(after.hand.some((id) => before.hand.includes(id))).toBe(false)
      await expect(
        page.getByRole('button', { name: '起手重抽已用' }),
      ).toBeDisabled()
    }
  }
})
