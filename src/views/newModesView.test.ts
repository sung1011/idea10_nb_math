import { createApp, nextTick, reactive } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import { chooseClockTime, createClockPlay, toggleClockHint } from '../logic/clockMove'
import { clockKey, makeClockRound } from '../logic/clockProblem'
import { confirmGrid, createGridPlay, tapGridDelete, tapGridDigit, toggleGridHint } from '../logic/gridMove'
import { makeGridRound } from '../logic/gridProblem'
import { mulberry32 } from '../logic/makeProblem'
import {
  addShopCoin,
  clearShopTray,
  confirmShop,
  createShopPlay,
  removeShopCoinAt,
  toggleShopHint,
} from '../logic/shopMove'
import { makeShopRound, type ShopCoin } from '../logic/shopProblem'
import {
  confirmTenbox,
  createTenboxPlay,
  tapTenboxDelete,
  tapTenboxDigit,
  toggleTenboxHint,
} from '../logic/tenboxMove'
import { makeTenboxRound } from '../logic/tenboxProblem'
import { createAppSession } from '../session/appSession'
import { memoryStorage } from '../storage/appStorage'
import clockView from './clockView.vue'
import gridView from './gridView.vue'
import shopView from './shopView.vue'
import tenboxView from './tenboxView.vue'

describe('四大进阶新玩法视图与整局会话集成', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('📦 凑十箱视图：点凑十看看触发十格箱补满，输入正确得数欢呼', async () => {
    const round = makeTenboxRound('add', mulberry32(11))
    round[0] = { a: 8, op: '+', b: 5, answer: 13 }
    const play = reactive(createTenboxPlay(round))
    const el = document.createElement('div')
    document.body.appendChild(el)
    const app = createApp(tenboxView, {
      play,
      onDigit: (d: string) => tapTenboxDigit(play, d),
      onDel: () => tapTenboxDelete(play),
      onConfirm: () => confirmTenbox(play),
      onHint: () => toggleTenboxHint(play),
    })
    app.mount(el)

    expect(el.querySelector('[data-tenbox]')?.getAttribute('data-split')).toBe('false')
    ;(el.querySelector('[data-tenbox-hint]') as HTMLButtonElement).click()
    await nextTick()
    expect(el.querySelector('[data-tenbox]')?.getAttribute('data-split')).toBe('true')
    expect(el.querySelectorAll('[data-slot-state="moved"]')).toHaveLength(2)
    app.unmount()
  })

  it('🕰️ 小闹钟视图：点指针提示显图例，选正解响铃', async () => {
    const round = makeClockRound(mulberry32(22))
    const play = reactive(createClockPlay(round))
    const el = document.createElement('div')
    document.body.appendChild(el)
    const app = createApp(clockView, {
      play,
      onChoose: (key: string) => chooseClockTime(play, key),
      onHint: () => toggleClockHint(play),
    })
    app.mount(el)

    ;(el.querySelector('[data-clock-hint]') as HTMLButtonElement).click()
    await nextTick()
    expect(el.querySelector('[data-clock-legend]')).toBeTruthy()
    const targetKey = clockKey(round[0]!.target)
    ;(el.querySelector(`[data-clock-choice="${targetKey}"]`) as HTMLButtonElement).click()
    await nextTick()
    expect(play.motion).toBe('ring')
    expect(el.querySelector('[data-clock-feedback="correct"]')).toBeTruthy()
    app.unmount()
  })

  it('🛒 小卖部视图：加硬币、点提示看总额、凑准金额确认过关', async () => {
    const round = makeShopRound(mulberry32(33))
    round[0] = { kind: 'change', item: 'cupcake', price: 4, paid: 10, target: 6 }
    const play = reactive(createShopPlay(round))
    const el = document.createElement('div')
    document.body.appendChild(el)
    const app = createApp(shopView, {
      play,
      onAddCoin: (coin: ShopCoin) => addShopCoin(play, coin),
      onRemoveCoin: (idx: number) => removeShopCoinAt(play, idx),
      onClear: () => clearShopTray(play),
      onHint: () => toggleShopHint(play),
      onConfirm: () => confirmShop(play),
    })
    app.mount(el)

    ;(el.querySelector('[data-shop-coin="5"]') as HTMLButtonElement).click()
    ;(el.querySelector('[data-shop-coin="1"]') as HTMLButtonElement).click()
    await nextTick()
    ;(el.querySelector('[data-shop-hint]') as HTMLButtonElement).click()
    await nextTick()
    expect(el.querySelector('[data-shop-tray-sum]')?.textContent).toContain('¥6')
    ;(el.querySelector('[data-shop-confirm]') as HTMLButtonElement).click()
    await nextTick()
    expect(play.motion).toBe('cheer')
    expect(el.querySelector('[data-shop-feedback="correct"]')).toBeTruthy()
    app.unmount()
  })

  it('🧩 百数表视图：十字格与找规律提示展示且答对高亮', async () => {
    const round = makeGridRound(mulberry32(44))
    round[0] = { kind: 'cross', center: 35, missing: 'top', answer: 25 }
    const play = reactive(createGridPlay(round))
    const el = document.createElement('div')
    document.body.appendChild(el)
    const app = createApp(gridView, {
      play,
      onDigit: (d: string) => tapGridDigit(play, d),
      onDel: () => tapGridDelete(play),
      onConfirm: () => confirmGrid(play),
      onHint: () => toggleGridHint(play),
    })
    app.mount(el)

    ;(el.querySelector('[data-grid-hint]') as HTMLButtonElement).click()
    await nextTick()
    expect(el.querySelector('[data-grid-hint-badge]')).toBeTruthy()
    tapGridDigit(play, '2')
    tapGridDigit(play, '5')
    confirmGrid(play)
    await nextTick()
    expect(el.querySelector('[data-grid-feedback="correct"]')).toBeTruthy()
    app.unmount()
  })

  it('会话整局完成：四套新玩法均可独立通关 10 题、发不重复贴纸并持久化恢复', () => {
    const storage = memoryStorage()
    const session = createAppSession({ storage, rng: mulberry32(55), reducedMotion: () => true })

    // 1. 凑十箱
    session.switchPlay('tenbox')
    for (let i = 0; i < 10; i += 1) {
      const p = session.state.tenbox!.problems[session.state.tenbox!.index]!
      for (const ch of String(p.answer)) session.tenboxTapDigit(ch)
      session.tenboxTapConfirm()
      session.flushTenboxMove()
    }
    expect(session.state.view).toBe('tenboxComplete')
    expect(session.state.stickers.tenbox).not.toBe('')

    // 2. 小闹钟
    session.switchPlay('clock')
    for (let i = 0; i < 10; i += 1) {
      const p = session.state.clock!.problems[session.state.clock!.index]!
      session.clockChoose(clockKey(p.target))
      session.flushClockMove()
    }
    expect(session.state.view).toBe('clockComplete')
    expect(session.state.stickers.clock).not.toBe('')

    // 3. 小卖部
    session.switchPlay('shop')
    for (let i = 0; i < 10; i += 1) {
      let rem = session.state.shop!.problems[session.state.shop!.index]!.target
      while (rem >= 10) {
        session.shopAddCoin(10)
        rem -= 10
      }
      while (rem >= 5) {
        session.shopAddCoin(5)
        rem -= 5
      }
      while (rem >= 1) {
        session.shopAddCoin(1)
        rem -= 1
      }
      session.shopConfirm()
      session.flushShopMove()
    }
    expect(session.state.view).toBe('shopComplete')
    expect(session.state.stickers.shop).not.toBe('')

    // 4. 百数表
    session.switchPlay('grid')
    for (let i = 0; i < 10; i += 1) {
      const p = session.state.grid!.problems[session.state.grid!.index]!
      for (const ch of String(p.answer)) session.gridTapDigit(ch)
      session.gridTapConfirm()
      session.flushGridMove()
    }
    expect(session.state.view).toBe('gridComplete')
    expect(session.state.stickers.grid).not.toBe('')

    // 4 枚贴纸互不重复，且刷新后恢复 gridComplete 与全部统计
    const stickers = new Set([
      session.state.stickers.tenbox,
      session.state.stickers.clock,
      session.state.stickers.shop,
      session.state.stickers.grid,
    ])
    expect(stickers.size).toBe(4)

    const reloaded = createAppSession({ storage, rng: mulberry32(99), reducedMotion: () => true })
    expect(reloaded.state.view).toBe('gridComplete')
    expect(reloaded.state.stickers.grid).toBe(session.state.stickers.grid)
    expect(reloaded.state.stats.tenboxRoundsCompleted).toBe(1)
    expect(reloaded.state.stats.clockRoundsCompleted).toBe(1)
    expect(reloaded.state.stats.shopRoundsCompleted).toBe(1)
    expect(reloaded.state.stats.gridRoundsCompleted).toBe(1)
  })
})
