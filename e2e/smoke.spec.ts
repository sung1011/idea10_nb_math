import { expect, test, type Page } from '@playwright/test'

const STORAGE_KEY = 'idea10Nb.v1'

async function readPlay(page: Page) {
  return page.evaluate((key) => {
    const raw = window.localStorage.getItem(key)
    return raw ? JSON.parse(raw).play : null
  }, STORAGE_KEY)
}

async function switchMode(page: Page, kind: string) {
  await page.locator('[data-play-switch]').click()
  await expect(page.locator('[data-play-picker]')).toBeVisible()
  await page.locator(`[data-play-option="${kind}"]`).click()
  await expect(page.locator('[data-play-picker]')).toBeHidden()
}

async function enterKeypadAnswer(page: Page, value: number) {
  for (const ch of String(value)) {
    await page.locator(`.keypad button`, { hasText: new RegExp(`^${ch}$`) }).click()
  }
  await page.locator('.keypad button[aria-label="确定"]').click()
}

test('全 12 种玩法从头到尾端到端冒烟：做完发贴纸、贴纸册、设置学习报告与重置锁', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`)
  })

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.clock.install()
  await page.goto('./')
  await expect(page.locator('[data-play-switch]')).toBeVisible()

  // 确认分组选玩法弹层包含全部 12 个玩法
  await page.locator('[data-play-switch]').click()
  await expect(page.locator('[data-play-option]')).toHaveCount(12)
  await page.locator('[data-play-picker-close]').click()

  // 1. ➕ 算式（默认进入）：跑完 10 题至完成页
  // 先触发一次存档确保首题写入 localStorage
  await page.locator('.keypad button[aria-label="删除"]').click()
  for (let q = 0; q < 10; q += 1) {
    const play = await readPlay(page)
    const prob = play.practice.problems[play.practice.index]
    await enterKeypadAnswer(page, prob.answer)
  }
  await expect(page.locator('[data-open-album]')).toBeVisible()

  // 2. ⚖️ 跷跷板（未知数 = b）
  await switchMode(page, 'seesaw')
  await expect(page.locator('.seesaw')).toBeVisible()
  for (let q = 0; q < 10; q += 1) {
    const play = await readPlay(page)
    const prob = play.seesaw.problems[play.seesaw.index]
    await enterKeypadAnswer(page, prob.b)
    await page.clock.runFor(2500)
  }
  await expect(page.locator('[data-again]')).toBeVisible()

  // 3. 🐭 小老鼠（未知数 = b）
  await switchMode(page, 'bowl')
  await expect(page.locator('.bowl')).toBeVisible()
  for (let q = 0; q < 10; q += 1) {
    const play = await readPlay(page)
    const prob = play.bowl.problems[play.bowl.index]
    await enterKeypadAnswer(page, prob.b)
    await page.clock.runFor(2500)
  }
  await expect(page.locator('[data-again]')).toBeVisible()

  // 4. 🐸 青蛙（选落点荷叶 + 跳）
  await switchMode(page, 'frog')
  await expect(page.locator('[data-frog-card]')).toBeVisible()
  for (let q = 0; q < 10; q += 1) {
    const play = await readPlay(page)
    const prob = play.frog.problems[play.frog.index]
    await page.locator(`[data-pad="${prob.answer}"]`).click()
    await page.locator('[data-frog-jump]').click()
    await page.clock.runFor(2500)
  }
  await expect(page.locator('[data-again]')).toBeVisible()

  // 5. 🚂 小火车（找两节凑成目标的车厢 + 发车）
  await switchMode(page, 'train')
  await expect(page.locator('[data-train-view]')).toBeVisible()
  for (let q = 0; q < 10; q += 1) {
    const play = await readPlay(page)
    const prob = play.train.problems[play.train.index] as {
      target: number
      cars: Array<{ id: string; value: number }>
    }
    let pair: [string, string] | null = null
    for (let i = 0; i < prob.cars.length && !pair; i += 1) {
      for (let j = i + 1; j < prob.cars.length; j += 1) {
        if (prob.cars[i]!.value + prob.cars[j]!.value === prob.target) {
          pair = [prob.cars[i]!.id, prob.cars[j]!.id]
          break
        }
      }
    }
    expect(pair).not.toBeNull()
    await page.locator(`[data-train-car="${pair![0]}"]`).click()
    await page.locator(`[data-train-car="${pair![1]}"]`).click()
    await page.locator('[data-train-depart]').click()
    await page.clock.runFor(2500)
  }
  await expect(page.locator('[data-again]')).toBeVisible()

  // 6. 🐊 小鳄鱼（点 >, =, <）
  await switchMode(page, 'croc')
  await expect(page.locator('[data-croc-view]')).toBeVisible()
  for (let q = 0; q < 10; q += 1) {
    const play = await readPlay(page)
    const prob = play.croc.problems[play.croc.index]
    await page.locator(`[data-croc-sign="${prob.answer}"]`).click()
    await page.clock.runFor(2500)
  }
  await expect(page.locator('[data-again]')).toBeVisible()

  // 7. 🐿️ 小松鼠
  await switchMode(page, 'squirrel')
  await expect(page.locator('[data-squirrel-view]')).toBeVisible()
  for (let q = 0; q < 10; q += 1) {
    const play = await readPlay(page)
    const prob = play.squirrel.problems[play.squirrel.index]
    await enterKeypadAnswer(page, prob.answer)
    await page.clock.runFor(2500)
  }
  await expect(page.locator('[data-again]')).toBeVisible()

  // 8. 📦 凑十箱
  await switchMode(page, 'tenbox')
  await expect(page.locator('[data-tenbox-view]')).toBeVisible()
  for (let q = 0; q < 10; q += 1) {
    const play = await readPlay(page)
    const prob = play.tenbox.problems[play.tenbox.index]
    await enterKeypadAnswer(page, prob.answer)
    await page.clock.runFor(2500)
  }
  await expect(page.locator('[data-again]')).toBeVisible()

  // 9. 🕰️ 小闹钟
  await switchMode(page, 'clock')
  await expect(page.locator('[data-clock-view]')).toBeVisible()
  for (let q = 0; q < 10; q += 1) {
    const play = await readPlay(page)
    const target = play.clock.problems[play.clock.index].target
    const key = `${target.hour}:${target.minute === 0 ? '00' : '30'}`
    await page.locator(`[data-clock-choice="${key}"]`).click()
    await page.clock.runFor(2500)
  }
  await expect(page.locator('[data-again]')).toBeVisible()

  // 10. ⏱️ 电子表
  await switchMode(page, 'digital')
  await expect(page.locator('[data-digital-view]')).toBeVisible()
  for (let q = 0; q < 10; q += 1) {
    const play = await readPlay(page)
    const target = play.digital.problems[play.digital.index].target
    const key = `${String(target.hour).padStart(2, '0')}:${String(target.minute).padStart(2, '0')}`
    await page.locator(`[data-digital-choice="${key}"]`).click()
    await page.clock.runFor(2500)
  }
  await expect(page.locator('[data-again]')).toBeVisible()

  // 11. 🛒 小卖部（贪心凑 10/5/1 硬币）
  await switchMode(page, 'shop')
  await expect(page.locator('[data-shop-view]')).toBeVisible()
  for (let q = 0; q < 10; q += 1) {
    const play = await readPlay(page)
    let remain = play.shop.problems[play.shop.index].target as number
    for (const coin of [10, 5, 1] as const) {
      while (remain >= coin) {
        await page.locator(`[data-shop-coin="${coin}"]`).click()
        remain -= coin
      }
    }
    await page.locator('[data-shop-confirm]').click()
    await page.clock.runFor(2500)
  }
  await expect(page.locator('[data-again]')).toBeVisible()

  // 12. 🧩 百数表
  await switchMode(page, 'grid')
  await expect(page.locator('[data-grid-view]')).toBeVisible()
  for (let q = 0; q < 10; q += 1) {
    const play = await readPlay(page)
    const prob = play.grid.problems[play.grid.index]
    await enterKeypadAnswer(page, prob.answer)
    await page.clock.runFor(2500)
  }
  await expect(page.locator('[data-again]')).toBeVisible()

  // 贴纸册：已完成 12 轮，展示 12 / 25
  await page.locator('[data-top-album]').click()
  await expect(page.locator('[data-sticker-album]')).toBeVisible()
  await expect(page.locator('[data-sticker-album]')).toContainText('12 / 25')
  await page.locator('[data-album-close]').click()

  // 家长设置：校验近 7 天学习报告（12 轮 · 100%）、展开全部 12 玩法、护眼提醒与自适应开关
  await page.locator('button[aria-label="设置"]').click()
  await expect(page.locator('[data-learning-report]')).toBeVisible()
  await expect(page.locator('[data-report-rounds]')).toHaveText('12 轮')
  await expect(page.locator('[data-report-accuracy]')).toHaveText('100%')
  await page.locator('[data-report-toggle-more]').click()
  await expect(page.locator('[data-report-play]')).toHaveCount(12)
  await page.locator('[data-daily-limit-option="5"]').click()
  await expect(page.locator('[data-today-rounds]')).toContainText('今天已完成 12 轮')
  await page.locator('[data-motion-calm]').click()
  await expect(page.locator('html')).toHaveClass(/calm-motion/)
  await page.locator('[data-adaptive-off]').click()
  await page.locator('button', { hasText: '返回' }).click()

  expect(errors).toEqual([])
})
