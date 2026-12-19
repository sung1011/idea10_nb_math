import { createApp, nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import blockHint from '../components/blockHint.vue'
import stickerAlbum from '../components/stickerAlbum.vue'
import { clockKey } from '../logic/clockProblem'
import { mulberry32 } from '../logic/makeProblem'
import { STICKER_IDS } from '../logic/stickerPool'
import type { SpeakSynth, SpeakUtterance } from '../logic/speakTask'
import { createAppSession } from '../session/appSession'
import { STORAGE_KEY, memoryStorage } from '../storage/appStorage'
import parentSettingsView from './parentSettingsView.vue'

function makeMockSynth() {
  const spoken: string[] = []
  let cancelled = 0
  const synth: SpeakSynth = {
    getVoices: () => [{ lang: 'zh-CN', name: 'Tingting', localService: true }],
    cancel: () => {
      cancelled += 1
    },
    speak: (u: SpeakUtterance) => {
      spoken.push(u.text)
    },
  }
  return { synth, spoken, getCancelled: () => cancelled }
}

describe('套餐 A+B 优化专项验证', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
  })

  afterEach(() => {
    document.body.innerHTML = ''
    vi.restoreAllMocks()
  })

  it('静音开关拦截全玩法 TTS 朗读，且切静音时立即 cancel', () => {
    const storage = memoryStorage()
    const { synth, spoken, getCancelled } = makeMockSynth()
    const session = createAppSession({ storage, rng: mulberry32(7), synth, reducedMotion: () => true })

    // 默认开启音效时，小闹钟/小卖部/百数表/小松鼠均可朗读
    session.switchPlay('clock')
    session.clockSpeak()
    expect(spoken.at(-1)).toContain('短红针')

    session.switchPlay('shop')
    session.shopSpeak()
    expect(spoken.at(-1)).toContain('买')

    session.switchPlay('grid')
    session.gridSpeak()
    expect(spoken.at(-1)).toContain('问号格')

    const countBeforeMute = spoken.length
    const cancelBeforeMute = getCancelled()

    // 切为静音：立即取消当前语音，并拦截后续所有朗读
    session.setSoundEnabled(false)
    expect(getCancelled()).toBeGreaterThan(cancelBeforeMute)

    session.gridSpeak()
    session.switchPlay('clock')
    session.clockSpeak()
    const target = session.state.clock!.problems[0]!.target
    session.clockChoose(clockKey(target))
    session.switchPlay('shop')
    session.shopSpeak()
    session.switchPlay('squirrel')
    session.squirrelSpeak()
    session.switchPlay('seesaw')
    session.seesawHelp()
    session.switchPlay('train')
    session.trainHelp()
    expect(spoken.length).toBe(countBeforeMute)

    // 重新开启后恢复朗读（答对小闹钟自动读出时间）
    session.setSoundEnabled(true)
    session.switchPlay('clock')
    session.flushClockMove()
    const nextTarget = session.state.clock!.problems[session.state.clock!.index]!.target
    session.clockChoose(clockKey(nextTarget))
    expect(spoken.at(-1)).toContain('点')
  })

  it('blockHint 大数减法可视化拿走（支持退位拆十），绝不直接泄露答案文字', () => {
    // 1. 借位减法：42 - 17 = 25（应拆 1 根十位木条为 10 个个位：剩 3 根木条其中 1 根虚线拿走，12 个个位其中 7 个虚线拿走）
    const el1 = document.createElement('div')
    document.body.appendChild(el1)
    const app1 = createApp(blockHint, {
      problem: { a: 42, b: 17, op: '-', answer: 25 },
    })
    app1.mount(el1)
    const box1 = el1.querySelector('[data-base10="sub"]')!
    expect(box1.getAttribute('data-borrowed')).toBe('true')
    expect(el1.querySelectorAll('.rod')).toHaveLength(3)
    expect(el1.querySelectorAll('.rod.gone')).toHaveLength(1)
    expect(el1.querySelectorAll('.cube.small')).toHaveLength(12)
    expect(el1.querySelectorAll('.cube.small.gone')).toHaveLength(7)
    expect(el1.textContent).not.toContain('25')
    app1.unmount()

    // 2. 不借位减法：54 - 21 = 33（5 根木条拿走 2 根，4 个个位拿走 1 个）
    const el2 = document.createElement('div')
    document.body.appendChild(el2)
    const app2 = createApp(blockHint, {
      problem: { a: 54, b: 21, op: '-', answer: 33 },
    })
    app2.mount(el2)
    expect(el2.querySelector('[data-base10="sub"]')?.getAttribute('data-borrowed')).toBe('false')
    expect(el2.querySelectorAll('.rod')).toHaveLength(5)
    expect(el2.querySelectorAll('.rod.gone')).toHaveLength(2)
    expect(el2.querySelectorAll('.cube.small')).toHaveLength(4)
    expect(el2.querySelectorAll('.cube.small.gone')).toHaveLength(1)
    expect(el2.textContent).not.toContain('33')
    app2.unmount()

    // 3. 超大数（>200）拆位展示：345 - 123 = 222，展示 10×34 + 5 减 10×12 + 3，绝不出现 222 或 剩 10×22
    const el3 = document.createElement('div')
    document.body.appendChild(el3)
    const app3 = createApp(blockHint, {
      problem: { a: 345, b: 123, op: '-', answer: 222 },
    })
    app3.mount(el3)
    expect(el3.textContent).toContain('10×34')
    expect(el3.textContent).toContain('10×12')
    expect(el3.textContent).not.toContain('剩')
    expect(el3.textContent).not.toContain('222')
    app3.unmount()
  })

  it('玩法内快捷模式与题型筛选：算式/凑十箱/小松鼠支持加减混合，小闹钟支持整半点，小卖部支持付钱找零', () => {
    const storage = memoryStorage()
    const session = createAppSession({ storage, rng: mulberry32(42), reducedMotion: () => true })

    // 算式切只练加法，未答题立即刷新为全加法
    session.applyPracticeMode('add')
    expect(session.state.mode).toBe('add')
    expect(session.state.problems.every((p) => p.op === '+')).toBe(true)

    // 凑十箱切破十减
    session.switchPlay('tenbox')
    session.applyTenboxMode('sub')
    expect(session.state.tenbox!.problems.every((p) => p.op === '-')).toBe(true)

    // 小松鼠切连加
    session.switchPlay('squirrel')
    session.applySquirrelMode('add')
    expect(session.state.squirrel!.problems.every((p) => p.op1 === '+' && p.op2 === '+')).toBe(true)

    // 小闹钟切只练半点与只练整点
    session.switchPlay('clock')
    session.applyClockFilter('half')
    expect(session.state.clock!.problems.every((p) => p.target.minute === 30)).toBe(true)
    session.applyClockFilter('whole')
    expect(session.state.clock!.problems.every((p) => p.target.minute === 0)).toBe(true)

    // 小卖部切只付钱与只找零
    session.switchPlay('shop')
    session.applyShopFilter('pay')
    expect(session.state.shop!.problems.every((p) => p.kind === 'pay')).toBe(true)
    session.applyShopFilter('change')
    expect(session.state.shop!.problems.every((p) => p.kind === 'change')).toBe(true)
  })

  it('贴纸收集次数持久化与 ×N 金星角标、25 款全集齐彩带', async () => {
    const storage = memoryStorage()
    const session = createAppSession({ storage, rng: mulberry32(99), reducedMotion: () => true })

    // 连续通关 26 局，至少有 1 款贴纸达到 ×2
    session.switchPlay('clock')
    for (let r = 0; r < 26; r += 1) {
      for (let i = 0; i < 10; i += 1) {
        const p = session.state.clock!.problems[session.state.clock!.index]!
        session.clockChoose(clockKey(p.target))
        session.flushClockMove()
      }
      if (r < 25) session.anotherClock()
    }

    const counts = session.state.stats.stickerCounts ?? {}
    const totalCount = Object.values(counts).reduce((sum, n) => sum + (n ?? 0), 0)
    expect(totalCount).toBe(26)
    expect(Object.values(counts).some((n) => (n ?? 0) >= 2)).toBe(true)

    // 重新加载后 stickerCounts 完整保留
    const reloaded = createAppSession({ storage, rng: mulberry32(100), reducedMotion: () => true })
    expect(reloaded.state.stats.stickerCounts).toEqual(counts)
    expect(JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}').stickerCounts).toEqual(counts)

    // 贴纸册渲染 ×N 金星角标与 25 款全集齐横幅
    const el = document.createElement('div')
    document.body.appendChild(el)
    const tapped: string[] = []
    const vueApp = createApp(stickerAlbum, {
      unlocked: STICKER_IDS,
      counts,
      onClose: () => {},
      onTap: (name: string) => tapped.push(name),
    })
    vueApp.mount(el)
    expect(el.querySelector('[data-album-complete]')).toBeTruthy()
    expect(el.querySelectorAll('[data-sticker-count]').length).toBeGreaterThanOrEqual(1)
    ;(el.querySelector('[data-album-slot="star"]') as HTMLButtonElement).click()
    await nextTick()
    expect(tapped).toEqual(['小星星'])
    vueApp.unmount()
  })

  it('设置页重置本应用数据带家长乘法锁，答错/空白禁止确认，答对解锁', async () => {
    let confirmed = 0
    const el = document.createElement('div')
    document.body.appendChild(el)
    const vueApp = createApp(parentSettingsView, {
      storageMessage: '',
      resetConfirming: true,
      buildVersion: '0.6.30',
      pending: [],
      history: [],
      updating: false,
      showInstall: false,
      installKind: 'manual',
      installGuide: '',
      installBusy: false,
      soundEnabled: true,
      onClose: () => {},
      onSound: () => {},
      onResetAsk: () => {},
      onResetCancel: () => {},
      onResetConfirm: () => {
        confirmed += 1
      },
      onUpdate: () => {},
      onInstall: () => {},
    })
    vueApp.mount(el)

    const lockEl = el.querySelector('[data-reset-lock-a]')!
    const a = Number(lockEl.getAttribute('data-reset-lock-a'))
    const b = Number(lockEl.getAttribute('data-reset-lock-b'))
    const input = el.querySelector('[data-reset-lock-input]') as HTMLInputElement
    const submit = el.querySelector('[data-reset-submit]') as HTMLButtonElement

    // 空白时禁止点击确认
    expect(submit.disabled).toBe(true)
    submit.click()
    expect(confirmed).toBe(0)

    // 输入错误答案依然禁用
    input.value = String(a * b + 1)
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
    expect(submit.disabled).toBe(true)

    // 输入正确答案解锁并可提交重置
    input.value = String(a * b)
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
    expect(submit.disabled).toBe(false)
    submit.click()
    expect(confirmed).toBe(1)
    vueApp.unmount()
  })
})
