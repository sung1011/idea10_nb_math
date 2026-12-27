import { createApp, nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import learningReport from '../components/learningReport.vue'
import { clockKey } from '../logic/clockProblem'
import { digitalKey } from '../logic/digitalProblem'
import { gridKey } from '../logic/gridProblem'
import {
  buildLearningReport,
  emptyLearning,
  LEARNING_KEY,
  readLearning,
  recordLearningRound,
} from '../logic/learningState'
import { mulberry32 } from '../logic/makeProblem'
import { tenboxSignature } from '../logic/tenboxProblem'
import { createAppSession } from '../session/appSession'
import { memoryStorage, STORAGE_KEY } from '../storage/appStorage'
import parentSettingsView from './parentSettingsView.vue'

const NOW = new Date(2026, 11, 26, 14, 0, 0).getTime()

function makeSession(storage = memoryStorage(), now = () => NOW) {
  const timers: Array<() => void> = []
  const session = createAppSession({
    storage,
    rng: mulberry32(23),
    now,
    reducedMotion: () => true,
    delay: (fn) => {
      timers.push(fn)
      return timers.length
    },
    cancelDelay: () => undefined,
  })
  const runTimers = () => {
    while (timers.length) timers.shift()!()
  }
  return { session, storage, runTimers }
}

function finishPracticeWithMistakes(
  session: ReturnType<typeof createAppSession>,
  wrongIndices: number[],
) {
  const wrongSet = new Set(wrongIndices)
  while (!session.state.settled) {
    const idx = session.state.index
    const p = session.state.problems[idx]!
    if (wrongSet.has(idx) && !session.state.wrongOnce[idx]) {
      session.state.input = String(p.answer === 9 ? 8 : 9)
      session.tapConfirm()
    }
    session.state.input = String(p.answer)
    session.tapConfirm()
  }
}

describe('套餐 E 会话级验证（全玩法错题重出 + 自适应 + 7 天报告）', () => {
  it('凑十箱答错的题会落盘并在下一局重出，首次答对后移出错题池', () => {
    const { session, storage, runTimers } = makeSession()
    session.switchPlay('tenbox')
    const missedProblem = session.state.tenbox!.problems[0]!
    const missedKey = tenboxSignature(missedProblem)

    // 第 1 题故意答错一次，再答对；其余 9 题一次答对
    session.tenboxTapDigit('1')
    session.tenboxTapConfirm()
    runTimers()
    for (let i = 0; i < 10 && session.state.view === 'tenbox'; i += 1) {
      const p = session.state.tenbox!.problems[session.state.tenbox!.index]!
      for (const ch of String(p.answer)) session.tenboxTapDigit(ch)
      session.tenboxTapConfirm()
      runTimers()
    }

    expect(session.state.view).toBe('tenboxComplete')
    const store1 = readLearning(storage, NOW)
    expect(store1.missed.tenbox).toContain(missedKey)
    expect(session.state.learningReport.totalRounds).toBe(1)
    expect(session.state.learningReport.plays[0]?.kind).toBe('tenbox')
    expect(session.state.learningReport.plays[0]?.accuracy).toBe(90)

    // 再来一局：错题自动重出
    session.anotherTenbox()
    expect(session.state.tenbox!.problems.map(tenboxSignature)).toContain(missedKey)

    // 本局全对：原错题移出错题池，且连对 >= 8 自动升进阶档
    for (let i = 0; i < 10 && session.state.view === 'tenbox'; i += 1) {
      const p = session.state.tenbox!.problems[session.state.tenbox!.index]!
      for (const ch of String(p.answer)) session.tenboxTapDigit(ch)
      session.tenboxTapConfirm()
      runTimers()
    }
    const store2 = readLearning(storage, NOW)
    expect(store2.missed.tenbox ?? []).not.toContain(missedKey)
    expect(store2.adaptive.tenbox?.level).toBe(3)
    expect(session.state.learningReport.plays[0]?.level).toBe(3)
  })

  it('小闹钟 / 电子表 / 百数表均记录错题重出与常错题型', () => {
    const { session, storage, runTimers } = makeSession()

    // 小闹钟：第 1 题答错
    session.switchPlay('clock')
    const c0 = session.state.clock!.problems[0]!
    const wrongClock = c0.choices.find((c) => clockKey(c) !== clockKey(c0.target))!
    session.clockChoose(clockKey(wrongClock))
    runTimers()
    for (let i = 0; i < 15 && session.state.view === 'clock'; i += 1) {
      const p = session.state.clock!.problems[session.state.clock!.index]!
      session.clockChoose(clockKey(p.target))
      runTimers()
    }
    expect(readLearning(storage, NOW).missed.clock).toContain(clockKey(c0.target))
    session.anotherClock()
    expect(session.state.clock!.problems.map((p) => clockKey(p.target))).toContain(clockKey(c0.target))

    // 电子表：第 1 题答错
    session.switchPlay('digital')
    const d0 = session.state.digital!.problems[0]!
    const wrongDig = d0.choices.find((c) => digitalKey(c) !== digitalKey(d0.target))!
    session.digitalChoose(digitalKey(wrongDig))
    runTimers()
    for (let i = 0; i < 15 && session.state.view === 'digital'; i += 1) {
      const p = session.state.digital!.problems[session.state.digital!.index]!
      session.digitalChoose(digitalKey(p.target))
      runTimers()
    }
    expect(readLearning(storage, NOW).missed.digital).toContain(digitalKey(d0.target))

    // 百数表：第 1 题答错
    session.switchPlay('grid')
    const g0 = session.state.grid!.problems[0]!
    const wrongAns = g0.answer === 99 ? '98' : '99'
    for (const ch of wrongAns) session.gridTapDigit(ch)
    session.gridTapConfirm()
    runTimers()
    for (let i = 0; i < 15 && session.state.view === 'grid'; i += 1) {
      const p = session.state.grid!.problems[session.state.grid!.index]!
      for (const ch of String(p.answer)) session.gridTapDigit(ch)
      session.gridTapConfirm()
      runTimers()
    }
    expect(readLearning(storage, NOW).missed.grid).toContain(gridKey(g0))
    expect(session.state.learningReport.totalRounds).toBe(3)
    expect(session.state.learningReport.plays).toHaveLength(3)
  })

  it('连续 3 题答错自动退回基础档；关闭自适应难度后固定标准档；重置清空学习记录', () => {
    const { session, storage } = makeSession()
    finishPracticeWithMistakes(session, [0, 1, 2])
    expect(readLearning(storage, NOW).adaptive.practice?.level).toBe(1)
    expect(session.state.learningReport.plays[0]?.levelLabel).toBe('基础')

    session.setAdaptiveEnabled(false)
    expect(JSON.parse(storage.getItem(STORAGE_KEY)!).adaptiveEnabled).toBe(false)
    expect(session.state.learningReport.plays[0]?.level).toBe(2)
    expect(session.state.learningReport.plays[0]?.levelLabel).toBe('标准')

    session.confirmReset()
    expect(storage.getItem(LEARNING_KEY)).toBeNull()
    expect(session.state.learningReport.totalRounds).toBe(0)
  })
})

describe('学习报告组件与设置页集成', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    localStorage.clear()
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, json: async () => [] })),
    )
  })

  afterEach(() => {
    document.body.innerHTML = ''
    localStorage.clear()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('learningReport 渲染空态、汇总卡片、常错题型与超 4 玩法展开折叠', async () => {
    const empty = buildLearningReport(emptyLearning(), NOW)
    const host = document.createElement('div')
    document.body.appendChild(host)
    const app1 = createApp(learningReport, { report: empty, adaptiveEnabled: true })
    app1.mount(host)
    await nextTick()
    expect(host.querySelector('[data-report-empty]')?.textContent).toContain('近 7 天还没有完成记录')
    app1.unmount()

    let store = emptyLearning()
    for (const kind of ['practice', 'tenbox', 'clock', 'shop', 'grid'] as const) {
      store = recordLearningRound(store, {
        kind,
        nowMs: NOW,
        questions: 10,
        firstTry: 8,
        wrongOnce: [true, true, false, false, false, false, false, false, false, false],
        mistakeTags: ['破十退位减'],
        nextMissed: ['k1'],
        adaptiveEnabled: true,
      })
    }
    const filled = buildLearningReport(store, NOW, { practiceMissedCount: 1, adaptiveEnabled: true })
    const app2 = createApp(learningReport, { report: filled, adaptiveEnabled: true })
    app2.mount(host)
    await nextTick()
    expect(host.querySelector('[data-report-rounds]')?.textContent).toBe('5 轮')
    expect(host.querySelector('[data-report-accuracy]')?.textContent).toBe('80%')
    expect(host.querySelectorAll('[data-report-play]')).toHaveLength(4)
    const more = host.querySelector('[data-report-toggle-more]') as HTMLButtonElement
    expect(more.textContent).toContain('展开其余 1 个玩法')
    more.click()
    await nextTick()
    expect(host.querySelectorAll('[data-report-play]')).toHaveLength(5)
    app2.unmount()
  })

  it('设置页渲染自适应开关与学习报告并响应切换事件', async () => {
    const onAdaptive = vi.fn()
    const report = buildLearningReport(emptyLearning(), NOW)
    const host = document.createElement('div')
    document.body.appendChild(host)
    const app = createApp(parentSettingsView, {
      storageMessage: '',
      resetConfirming: false,
      buildVersion: '0.6.35',
      pending: [],
      history: [],
      updating: false,
      showInstall: false,
      installKind: 'none',
      installGuide: '',
      installBusy: false,
      adaptiveEnabled: true,
      learningReport: report,
      onAdaptive,
    })
    app.mount(host)
    await nextTick()
    expect(host.querySelector('[data-learning-report]')).not.toBeNull()
    ;(host.querySelector('[data-adaptive-off]') as HTMLButtonElement).click()
    expect(onAdaptive).toHaveBeenCalledWith(false)
    app.unmount()
  })

  it('整页集成：完成一轮算数后打开设置页可见近 7 天学习报告与正确率', async () => {
    const { default: app } = await import('../app.vue')
    const el = document.createElement('div')
    document.body.appendChild(el)
    const vueApp = createApp(app)
    vueApp.mount(el)
    await vi.dynamicImportSettled()
    await nextTick()

    for (let i = 0; i < 10; i += 1) {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace' }))
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
      const practice = saved.play?.practice
      if (!practice || practice.settled) break
      const answer = practice.problems[practice.index].answer as number
      if (i === 0) {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: String(answer === 9 ? 8 : 9) }))
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
      }
      for (const digit of String(answer)) {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: digit }))
      }
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
      await nextTick()
    }

    const gear = el.querySelector('button[aria-label="设置"]') as HTMLButtonElement
    gear.click()
    await vi.dynamicImportSettled()
    await Promise.resolve()
    await nextTick()

    expect(el.querySelector('[data-report-rounds]')?.textContent).toBe('1 轮')
    expect(el.querySelector('[data-report-accuracy]')?.textContent).toBe('90%')
    expect(el.querySelector('[data-mistake-tag]')).not.toBeNull()
    vueApp.unmount()
  })
})
