import { createApp, nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import restReminder from '../components/restReminder.vue'
import { clockKey } from '../logic/clockProblem'
import {
  DAILY_KEY,
  isDailyLimit,
  localDateKey,
  readDaily,
  restMessage,
  shouldRemindRest,
  writeDaily,
} from '../logic/dailyPlay'
import { mulberry32 } from '../logic/makeProblem'
import { parentLockPassed, rollParentLock } from '../logic/parentLock'
import type { SpeakSynth, SpeakUtterance } from '../logic/speakTask'
import { createAppSession } from '../session/appSession'
import { STORAGE_KEY, memoryStorage, parseSave } from '../storage/appStorage'
import parentSettingsView from './parentSettingsView.vue'

const DAY1 = new Date(2026, 11, 26, 9, 0, 0).getTime()
const DAY2 = new Date(2026, 11, 27, 9, 0, 0).getTime()

function finishPractice(session: ReturnType<typeof createAppSession>) {
  while (!session.state.settled) {
    const problem = session.state.problems[session.state.index]!
    session.state.input = String(problem.answer)
    session.tapConfirm()
  }
}

function mockSynth() {
  const spoken: string[] = []
  const synth: SpeakSynth = {
    getVoices: () => [{ lang: 'zh-CN', name: 'Tingting', localService: true }],
    cancel: () => undefined,
    speak: (u: SpeakUtterance) => {
      spoken.push(u.text)
    },
  }
  return { synth, spoken }
}

function makeSession(storage = memoryStorage(), now = () => DAY1) {
  const timers: Array<() => void> = []
  const { synth, spoken } = mockSynth()
  const session = createAppSession({
    storage,
    rng: mulberry32(11),
    now,
    synth,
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
  return { session, storage, spoken, runTimers }
}

describe('dailyPlay 逻辑', () => {
  it('按本地日期分桶，跨天清零，坏数据回落', () => {
    const storage = memoryStorage()
    const day = localDateKey(DAY1)
    expect(day).toBe('2026-12-26')
    writeDaily(storage, { date: day, rounds: 4, unlocked: true })
    expect(readDaily(storage, day)).toEqual({ date: day, rounds: 4, unlocked: true })
    expect(readDaily(storage, localDateKey(DAY2))).toEqual({ date: '2026-12-27', rounds: 0, unlocked: false })
    storage.setItem(DAILY_KEY, '{bad json')
    expect(readDaily(storage, day).rounds).toBe(0)
    storage.setItem(DAILY_KEY, JSON.stringify({ date: day, rounds: -3 }))
    expect(readDaily(storage, day).rounds).toBe(0)
  })

  it('只认 3/5/8/10 轮，家长解锁后当天不再提醒', () => {
    expect([3, 5, 8, 10].every(isDailyLimit)).toBe(true)
    expect(isDailyLimit(4)).toBe(false)
    expect(isDailyLimit('5')).toBe(false)
    expect(shouldRemindRest({ date: 'd', rounds: 3, unlocked: false }, 3)).toBe(true)
    expect(shouldRemindRest({ date: 'd', rounds: 2, unlocked: false }, 3)).toBe(false)
    expect(shouldRemindRest({ date: 'd', rounds: 9, unlocked: true }, 3)).toBe(false)
    expect(shouldRemindRest({ date: 'd', rounds: 9, unlocked: false }, undefined)).toBe(false)
    expect(restMessage(5)).toContain('5轮')
  })

  it('家长乘法锁只接受正确乘积', () => {
    const lock = rollParentLock(() => 0)
    expect(lock).toEqual({ a: 6, b: 4 })
    expect(parentLockPassed(lock, ' 24 ')).toBe(true)
    expect(parentLockPassed(lock, '25')).toBe(false)
    expect(parentLockPassed(lock, '')).toBe(false)
  })
})

describe('护眼与动画设置（会话）', () => {
  it('设置写入存档并能读回；非法值不落盘', () => {
    const { session, storage } = makeSession()
    session.setDailyLimit(5)
    session.setCalmMotion(true)
    const saved = parseSave(JSON.parse(storage.getItem(STORAGE_KEY)!))!
    expect(saved.dailyLimit).toBe(5)
    expect(saved.calmMotion).toBe(true)
    session.setDailyLimit(null)
    session.setCalmMotion(false)
    const cleared = JSON.parse(storage.getItem(STORAGE_KEY)!)
    expect(cleared.dailyLimit).toBeUndefined()
    expect(cleared.calmMotion).toBeUndefined()
    expect(parseSave({ ...cleared, dailyLimit: 7, calmMotion: 'yes' })!.dailyLimit).toBeUndefined()
  })

  it('任一玩法完成都计入今日轮数，达到约定时弹出休息提醒并朗读', () => {
    const { session, spoken, runTimers } = makeSession()
    session.setDailyLimit(3)
    finishPractice(session)
    session.anotherRound()
    finishPractice(session)
    expect(session.state.todayRounds).toBe(2)
    expect(session.state.restPrompt).toBe(false)

    session.switchPlay('clock')
    for (let i = 0; i < 40 && session.state.view === 'clock'; i += 1) {
      const play = session.state.clock!
      session.clockChoose(clockKey(play.problems[play.index]!.target))
      runTimers()
    }
    expect(session.state.view).toBe('clockComplete')
    expect(session.state.todayRounds).toBe(3)
    expect(session.state.restPrompt).toBe(true)
    runTimers()
    expect(spoken.at(-1)).toContain('今天已经玩了3轮')
  })

  it('“好的”只关闭本次，下次完成仍会提醒；家长解锁后当天不再提醒，跨天重新计数', () => {
    const storage = memoryStorage()
    let now = DAY1
    const first = makeSession(storage, () => now)
    first.session.setDailyLimit(3)
    writeDaily(storage, { date: localDateKey(DAY1), rounds: 2, unlocked: false })
    finishPractice(first.session)
    expect(first.session.state.restPrompt).toBe(true)
    first.session.dismissRest()
    expect(first.session.state.restPrompt).toBe(false)

    first.session.anotherRound()
    finishPractice(first.session)
    expect(first.session.state.restPrompt).toBe(true)
    first.session.unlockRest()
    expect(first.session.state.restPrompt).toBe(false)
    expect(readDaily(storage, localDateKey(DAY1)).unlocked).toBe(true)

    first.session.anotherRound()
    finishPractice(first.session)
    expect(first.session.state.todayRounds).toBe(5)
    expect(first.session.state.restPrompt).toBe(false)

    now = DAY2
    const second = makeSession(storage, () => now)
    expect(second.session.state.todayRounds).toBe(0)
    expect(second.session.state.restUnlocked).toBe(false)
  })

  it('提醒打开时键盘不驱动后面的游戏，Esc 关闭', () => {
    const { session } = makeSession()
    session.setDailyLimit(3)
    session.state.restPrompt = true
    const index = session.state.index
    session.handleKeydown(new KeyboardEvent('keydown', { key: '5' }))
    expect(session.state.input).toBe('')
    expect(session.state.index).toBe(index)
    session.handleKeydown(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(session.state.restPrompt).toBe(false)
  })

  it('重置数据同时清空今日计数', () => {
    const { session, storage } = makeSession()
    writeDaily(storage, { date: localDateKey(DAY1), rounds: 6, unlocked: true })
    finishPractice(session)
    session.confirmReset()
    expect(storage.getItem(DAILY_KEY)).toBeNull()
    expect(session.state.todayRounds).toBe(0)
    expect(session.state.restUnlocked).toBe(false)
  })
})

describe('护眼提醒与设置界面', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
  })

  afterEach(() => {
    document.body.innerHTML = ''
    vi.restoreAllMocks()
  })

  it('休息弹层：好的→rest；家长答对乘法才可解锁', async () => {
    const onRest = vi.fn()
    const onUnlock = vi.fn()
    const host = document.createElement('div')
    document.body.appendChild(host)
    const app = createApp(restReminder, { rounds: 5, limit: 5, onRest, onUnlock })
    app.mount(host)
    await nextTick()
    expect(host.textContent).toContain('今天已经玩了 5 轮啦')
    expect(host.querySelector('[data-rest-limit]')!.textContent).toContain('5 轮')
    ;(host.querySelector('[data-rest-ok]') as HTMLButtonElement).click()
    expect(onRest).toHaveBeenCalledTimes(1)

    ;(host.querySelector('[data-rest-ask]') as HTMLButtonElement).click()
    await nextTick()
    const label = host.querySelector('[data-rest-lock-a]') as HTMLElement
    const a = Number(label.dataset.restLockA)
    const b = Number(label.dataset.restLockB)
    const input = host.querySelector('[data-rest-lock-input]') as HTMLInputElement
    const unlock = host.querySelector('[data-rest-unlock]') as HTMLButtonElement
    input.value = String(a * b + 1)
    input.dispatchEvent(new Event('input'))
    await nextTick()
    expect(unlock.disabled).toBe(true)
    input.value = String(a * b)
    input.dispatchEvent(new Event('input'))
    await nextTick()
    expect(unlock.disabled).toBe(false)
    unlock.click()
    expect(onUnlock).toHaveBeenCalledTimes(1)
    app.unmount()
  })

  it('设置页：动画与每日轮数选项发出事件并显示今日轮数', async () => {
    const onMotion = vi.fn()
    const onDailyLimit = vi.fn()
    const host = document.createElement('div')
    document.body.appendChild(host)
    const app = createApp(parentSettingsView, {
      storageMessage: '',
      resetConfirming: false,
      buildVersion: '0.0.0',
      pending: [],
      history: [],
      updating: false,
      showInstall: false,
      installKind: 'none',
      installGuide: '',
      installBusy: false,
      calmMotion: false,
      dailyLimit: 5,
      todayRounds: 2,
      onMotion,
      onDailyLimit,
    })
    app.mount(host)
    await nextTick()
    expect(host.querySelector('[data-today-rounds]')!.textContent).toContain('今天已完成 2 轮')
    const five = host.querySelector('[data-daily-limit-option="5"]') as HTMLButtonElement
    expect(five.getAttribute('aria-pressed')).toBe('true')
    ;(host.querySelector('[data-daily-limit-option="8"]') as HTMLButtonElement).click()
    ;(host.querySelector('[data-daily-limit-option="0"]') as HTMLButtonElement).click()
    expect(onDailyLimit.mock.calls).toEqual([[8], [null]])
    ;(host.querySelector('[data-motion-calm]') as HTMLButtonElement).click()
    expect(onMotion).toHaveBeenCalledWith(true)
    app.unmount()
  })
})

describe('护眼（整页集成）', () => {
  beforeEach(() => {
    localStorage.clear()
    document.body.innerHTML = ''
    document.documentElement.classList.remove('calm-motion')
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, json: async () => [] })),
    )
  })

  afterEach(() => {
    document.body.innerHTML = ''
    document.documentElement.classList.remove('calm-motion')
    localStorage.clear()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  async function flush() {
    await vi.dynamicImportSettled()
    await Promise.resolve()
    await nextTick()
  }

  it('柔和动画挂到 html 根节点；做满约定轮数后整页弹出休息提醒，点“好的”关闭', async () => {
    const { default: app } = await import('../app.vue')
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 5,
        mode: 'add',
        roundsCompleted: 0,
        firstTryCorrect: 0,
        hintUsed: 0,
        stickerCount: 0,
        stickerBag: [],
        stickerBagNext: 0,
        calmMotion: true,
        dailyLimit: 3,
        play: null,
      }),
    )
    writeDaily(localStorage, { date: localDateKey(Date.now()), rounds: 2, unlocked: false })
    const el = document.createElement('div')
    document.body.appendChild(el)
    const vueApp = createApp(app)
    vueApp.mount(el)
    await flush()
    expect(document.documentElement.classList.contains('calm-motion')).toBe(true)
    expect(el.querySelector('[data-rest-reminder]')).toBeNull()

    for (let i = 0; i < 10; i += 1) {
      // 退格会触发存档，借存档里的题目拿到答案
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace' }))
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
      const practice = saved.play?.practice
      if (!practice || practice.settled) break
      const answer = practice.problems[practice.index].answer as number
      for (const digit of String(answer)) {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: digit }))
      }
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
      await flush()
    }
    expect(el.querySelector('[data-rest-reminder]')).not.toBeNull()
    ;(el.querySelector('[data-rest-ok]') as HTMLButtonElement).click()
    await flush()
    expect(el.querySelector('[data-rest-reminder]')).toBeNull()
    vueApp.unmount()
  })
})
