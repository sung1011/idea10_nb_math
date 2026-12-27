import { describe, expect, it } from 'vitest'
import { ACKED_VERSION_KEY } from '../logic/appVersion'
import { isFrogProblem } from '../logic/frogProblem'
import { isZeroRelated, mulberry32, problemKey, type Problem } from '../logic/makeProblem'
import { DEFAULT_SAVE, STORAGE_KEY, memoryStorage } from '../storage/appStorage'
import {
  createAppSession,
  hasBusyProgress,
  hasRoundProgress,
  SEESAW_CELEBRATE_MS,
  SEESAW_HOLD_MS,
  SEESAW_LEVEL_MS,
} from './appSession'

function answerCurrent(session: ReturnType<typeof createAppSession>) {
  const problem = session.state.problems[session.state.index]
  if (!problem) throw new Error('no problem')
  session.state.input = String(problem.answer)
  session.tapConfirm()
}

function finishRound(session: ReturnType<typeof createAppSession>) {
  while (!session.state.settled) {
    answerCurrent(session)
  }
}

describe('练习会话', () => {
  it('默认打开即练，混合 10 题', () => {
    const session = createAppSession({ storage: memoryStorage(), rng: mulberry32(1) })
    expect(session.state.view).toBe('practice')
    expect(session.state.mode).toBe('mix')
    expect(session.state.problems).toHaveLength(10)
    expect(session.state.problems.some((item) => item.op === '+')).toBe(true)
    expect(session.state.problems.some((item) => item.op === '-')).toBe(true)
  })

  it('空确定不前进；答错留在本题且不计首次答对', () => {
    const session = createAppSession({ storage: memoryStorage(), rng: mulberry32(2) })
    const firstKey = problemKey(session.state.problems[0]!)
    session.tapConfirm()
    expect(session.state.index).toBe(0)
    session.tapDigit('9')
    session.tapDigit('9')
    session.tapConfirm()
    expect(session.state.index).toBe(0)
    expect(session.state.input).toBe('')
    expect(session.state.wrongOnce[0]).toBe(true)
    answerCurrent(session)
    expect(problemKey(session.state.problems[session.state.index]!)).not.toBe(firstKey)
    finishRound(session)
    expect(session.state.stats.firstTryCorrect).toBeLessThan(10)
    expect(session.state.stats.roundsCompleted).toBe(1)
  })

  it('用了提示仍可计首次答对，提示另计', () => {
    const session = createAppSession({ storage: memoryStorage(), rng: mulberry32(3) })
    session.toggleHint()
    session.toggleHint()
    session.toggleHint()
    expect(session.state.hintThisRound).toBe(1)
    answerCurrent(session)
    finishRound(session)
    expect(session.state.stats.hintUsed).toBe(1)
    expect(session.state.stats.firstTryCorrect).toBe(10)
    expect(session.state.stats.stickerCount).toBe(1)
  })

  it('快速重复确定不跳题', () => {
    const session = createAppSession({ storage: memoryStorage(), rng: mulberry32(4) })
    const answer = String(session.state.problems[0]!.answer)
    session.state.input = answer
    session.tapConfirm()
    session.tapConfirm()
    expect(session.state.index).toBe(1)
    expect(session.state.settled).toBe(false)
  })

  it('末题完成统计只加一次，完成页不再自动续', () => {
    const storage = memoryStorage()
    const session = createAppSession({ storage, rng: mulberry32(5) })
    finishRound(session)
    expect(session.state.view).toBe('complete')
    expect(session.state.stats.roundsCompleted).toBe(1)
    expect(session.state.stats.stickerCount).toBe(1)
    session.tapConfirm()
    session.anotherRound()
    expect(session.state.view).toBe('practice')
    expect(session.state.stats.roundsCompleted).toBe(1)
    finishRound(session)
    expect(session.state.stats.roundsCompleted).toBe(2)
    session.tapConfirm()
    expect(session.state.stats.roundsCompleted).toBe(2)
    expect(session.state.view).toBe('complete')
  })

  it('模式切换后新轮生效，未改模式则续当前轮', () => {
    const session = createAppSession({ storage: memoryStorage(), rng: mulberry32(6) })
    const original = session.state.problems.map(problemKey)
    session.openSettings()
    session.closeSettings()
    expect(session.state.problems.map(problemKey)).toEqual(original)
    session.openSettings()
    session.setMode('add')
    session.closeSettings()
    expect(session.state.view).toBe('practice')
    expect(session.state.index).toBe(0)
    expect(session.state.problems.every((item) => item.op === '+')).toBe(true)
    session.openSettings()
    session.setMode('sub')
    session.closeSettings()
    expect(session.state.problems.every((item) => item.op === '-')).toBe(true)
  })

  it('完成页刷新仍停在完成页且统计不加', () => {
    const storage = memoryStorage()
    const first = createAppSession({ storage, rng: mulberry32(8) })
    first.openSettings()
    first.setMode('sub')
    first.closeSettings()
    finishRound(first)
    expect(first.state.stats.roundsCompleted).toBe(1)
    const again = createAppSession({ storage, rng: mulberry32(9) })
    expect(again.state.view).toBe('complete')
    expect(again.state.mode).toBe('sub')
    expect(again.state.settled).toBe(true)
    expect(again.state.stats.roundsCompleted).toBe(1)
    const third = createAppSession({ storage, rng: mulberry32(10) })
    expect(third.state.stats.roundsCompleted).toBe(1)
    expect(third.state.view).toBe('complete')
    third.anotherRound()
    expect(third.state.view).toBe('practice')
    expect(third.state.problems.every((item) => item.op === '-')).toBe(true)
    const replay = JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}')
    expect(replay.roundsCompleted).toBe(1)
    expect(replay.play.view).toBe('practice')
    expect(replay.play.practice.index).toBe(0)
    expect(replay.play.practice.settled).toBe(false)
    const fourth = createAppSession({ storage, rng: mulberry32(11) })
    expect(fourth.state.view).toBe('practice')
    expect(fourth.state.stats.roundsCompleted).toBe(1)
    expect(fourth.state.problems).toEqual(third.state.problems)
  })

  it('坏存档不覆盖，完成轮次也不写坏键', () => {
    const storage = memoryStorage({ [STORAGE_KEY]: '{bad' })
    const session = createAppSession({ storage, rng: mulberry32(10) })
    expect(session.state.writable).toBe(false)
    finishRound(session)
    expect(storage.getItem(STORAGE_KEY)).toBe('{bad')
    expect(session.state.stats.roundsCompleted).toBe(0)
    expect(session.state.storageMessage).toContain('损坏')
    expect(session.state.view).toBe('complete')
  })

  it('写入失败有提示且不把统计当成已保存', () => {
    const storage = {
      getItem() {
        return null
      },
      setItem() {
        throw new Error('quota')
      },
      removeItem() {},
    }
    const session = createAppSession({ storage, rng: mulberry32(11) })
    finishRound(session)
    expect(session.state.stats).toEqual(DEFAULT_SAVE)
    expect(session.state.storageMessage).toContain('写入失败')
  })

  it('重置需确认且只清本应用', () => {
    const storage = memoryStorage({ otherApp: 'keep' })
    const session = createAppSession({ storage, rng: mulberry32(12) })
    finishRound(session)
    session.openSettings()
    session.requestReset()
    session.cancelReset()
    expect(session.state.stats.roundsCompleted).toBe(1)
    session.requestReset()
    session.confirmReset()
    expect(session.state.stats.roundsCompleted).toBe(0)
    expect(session.state.mode).toBe('mix')
    expect(session.state.view).toBe('practice')
    expect(storage.getItem('otherApp')).toBe('keep')
    expect(storage.getItem(ACKED_VERSION_KEY)).toBeNull()
    const afterReset = JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}')
    expect(afterReset.roundsCompleted).toBe(0)
    expect(afterReset.play.practice.index).toBe(0)
    expect(afterReset.play.view).toBe('practice')
  })

  it('做题中有进展才算本轮进度', () => {
    const blank = createAppSession({ storage: memoryStorage(), rng: mulberry32(14) })
    expect(hasRoundProgress(blank.state)).toBe(false)
    blank.tapDigit('1')
    expect(hasRoundProgress(blank.state)).toBe(true)

    const hinted = createAppSession({ storage: memoryStorage(), rng: mulberry32(15) })
    hinted.toggleHint()
    expect(hasRoundProgress(hinted.state)).toBe(true)

    const wrong = createAppSession({ storage: memoryStorage(), rng: mulberry32(16) })
    wrong.tapDigit('9')
    wrong.tapDigit('9')
    wrong.tapConfirm()
    expect(hasRoundProgress(wrong.state)).toBe(true)

    const answered = createAppSession({ storage: memoryStorage(), rng: mulberry32(17) })
    answerCurrent(answered)
    expect(hasRoundProgress(answered.state)).toBe(true)

    const done = createAppSession({ storage: memoryStorage(), rng: mulberry32(18) })
    finishRound(done)
    expect(done.state.view).toBe('complete')
    expect(hasRoundProgress(done.state)).toBe(false)
    done.openSettings()
    expect(hasRoundProgress(done.state)).toBe(false)
  })

  it('进设置不清空输入，设置中未完成轮次仍算进度', () => {
    const session = createAppSession({ storage: memoryStorage(), rng: mulberry32(22) })
    session.tapDigit('3')
    session.openSettings()
    expect(session.state.view).toBe('settings')
    expect(session.state.input).toBe('3')
    expect(hasRoundProgress(session.state)).toBe(true)
    session.closeSettings()
    expect(session.state.view).toBe('practice')
    expect(session.state.input).toBe('3')
    expect(hasRoundProgress(session.state)).toBe(true)
  })

  it('旧 v1 统计存档可继续用，新轮仍是 10 题', () => {
    const storage = memoryStorage({
      [STORAGE_KEY]: JSON.stringify({
        version: 1,
        mode: 'sub',
        roundsCompleted: 12,
        firstTryCorrect: 48,
        hintUsed: 3,
        stickerCount: 12,
      }),
    })
    const session = createAppSession({ storage, rng: mulberry32(21) })
    expect(session.state.mode).toBe('sub')
    expect(session.state.stats.roundsCompleted).toBe(12)
    expect(session.state.stats.firstTryCorrect).toBe(48)
    expect(session.state.problems).toHaveLength(10)
    expect(session.state.problems.every((item) => item.op === '-')).toBe(true)
  })

  it('硬件数字键可用，输入框中不拦截', () => {
    const session = createAppSession({ storage: memoryStorage(), rng: mulberry32(13) })
    const field = document.createElement('input')
    const blocked = new KeyboardEvent('keydown', { key: '7', bubbles: true, cancelable: true })
    Object.defineProperty(blocked, 'target', { value: field })
    session.handleKeydown(blocked)
    expect(session.state.input).toBe('')

    const allowed = new KeyboardEvent('keydown', { key: '7', bubbles: true, cancelable: true })
    Object.defineProperty(allowed, 'target', { value: document.body })
    session.handleKeydown(allowed)
    expect(session.state.input).toBe('7')
  })
})

function mockDelay() {
  let pending: (() => void) | null = null
  const waits: number[] = []
  return {
    waits,
    delay(fn: () => void, ms = 0) {
      pending = fn
      waits.push(ms)
      return 1
    },
    cancel() {
      pending = null
    },
    fire() {
      const fn = pending
      pending = null
      if (!fn) throw new Error('no pending timer')
      fn()
    },
    isEmpty() {
      return pending === null
    },
  }
}

function instantDelay() {
  return {
    delay(fn: () => void) {
      fn()
      return 1
    },
    cancelDelay() {},
  }
}

describe('自动存档恢复', () => {
  it('v1 统计可迁移；初始化不覆盖；输入刷新仍在', () => {
    const storage = memoryStorage({
      [STORAGE_KEY]: JSON.stringify({
        version: 1,
        mode: 'add',
        roundsCompleted: 7,
        firstTryCorrect: 20,
        hintUsed: 2,
        stickerCount: 7,
      }),
    })
    const session = createAppSession({ storage, rng: mulberry32(60) })
    expect(session.state.stats.roundsCompleted).toBe(7)
    expect(JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}').version).toBe(1)
    session.tapDigit('3')
    const saved = JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}')
    expect(saved.version).toBe(5)
    expect(saved.play.practice.input).toBe('3')
    expect(saved.roundsCompleted).toBe(7)
    const again = createAppSession({ storage, rng: mulberry32(61) })
    expect(again.state.input).toBe('3')
    expect(again.state.mode).toBe('add')
    expect(again.state.view).toBe('practice')
    expect(again.state.problems).toEqual(session.state.problems)
  })

  it('设置里改模式未退出就刷新：新模式新题且不丢跷跷板', () => {
    const storage = memoryStorage()
    const session = createAppSession({ storage, rng: mulberry32(62), reducedMotion: () => true })
    session.openSeesaw()
    session.seesawTapDigit('2')
    session.openSettings()
    session.setMode('add')
    expect(session.state.problems.some((item) => item.op === '-')).toBe(true)
    const disk = JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}')
    expect(disk.mode).toBe('add')
    expect(disk.play.practice.mode).toBe('add')
    expect(disk.play.practice.problems.every((item: { op: string }) => item.op === '+')).toBe(true)
    expect(disk.play.seesaw.input).toBe('2')
    expect(disk.play.bowl).toBeNull()
    expect(disk.play.view).toBe('seesaw')
    const again = createAppSession({ storage, rng: mulberry32(63), reducedMotion: () => true })
    expect(again.state.mode).toBe('add')
    expect(again.state.view).toBe('seesaw')
    expect(again.state.problems.every((item) => item.op === '+')).toBe(true)
    expect(again.state.seesaw?.input).toBe('2')
  })

  it('更高版本不覆盖；写失败不改统计', () => {
    const raw = JSON.stringify({ ...DEFAULT_SAVE, version: 6, roundsCompleted: 9 })
    const frozen = memoryStorage({ [STORAGE_KEY]: raw, otherApp: 'keep' })
    const blocked = createAppSession({ storage: frozen, rng: mulberry32(64) })
    blocked.tapDigit('1')
    expect(frozen.getItem(STORAGE_KEY)).toBe(raw)
    expect(frozen.getItem('otherApp')).toBe('keep')

    const failing = {
      getItem() {
        return null
      },
      setItem() {
        throw new Error('quota')
      },
      removeItem() {},
    }
    const session = createAppSession({ storage: failing, rng: mulberry32(65) })
    session.tapDigit('2')
    expect(session.state.stats).toEqual(DEFAULT_SAVE)
    expect(session.state.storageMessage).toContain('写入失败')
  })

  it('旧存档 view 为 bus 时平滑回退到算术页并保留历史局数与输入', () => {
    const storage = memoryStorage()
    const seed = createAppSession({ storage, rng: mulberry32(66), reducedMotion: () => true })
    seed.tapDigit('4')
    const raw = JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}') as Record<string, unknown> & {
      play: Record<string, unknown>
    }
    raw.busTripsCompleted = 3
    raw.play.view = 'bus'
    raw.play.bus = { stationIndex: 2 }
    storage.setItem(STORAGE_KEY, JSON.stringify(raw))
    const restored = createAppSession({ storage, rng: mulberry32(67), reducedMotion: () => true })
    expect(restored.state.view).toBe('practice')
    expect(restored.state.input).toBe('4')
    expect(restored.state.stats.busTripsCompleted).toBe(3)
    expect(restored.state.writable).toBe(true)
  })

  it('设置刷新回到进入前玩法；算术里改模式未退出则新开算术', () => {
    const storage = memoryStorage()
    const session = createAppSession({ storage, rng: mulberry32(68), reducedMotion: () => true })
    session.tapDigit('5')
    session.toggleHint()
    session.openSettings()
    const fromSettings = createAppSession({ storage, rng: mulberry32(69) })
    expect(fromSettings.state.view).toBe('practice')
    expect(fromSettings.state.input).toBe('5')
    expect(fromSettings.state.showHint).toBe(true)
    fromSettings.openSettings()
    fromSettings.setMode('add')
    const afterMode = createAppSession({ storage, rng: mulberry32(70) })
    expect(afterMode.state.view).toBe('practice')
    expect(afterMode.state.mode).toBe('add')
    expect(afterMode.state.input).toBe('')
    expect(afterMode.state.problems.every((item) => item.op === '+')).toBe(true)
  })

  it('有效快照初始化不覆盖', () => {
    const storage = memoryStorage()
    const session = createAppSession({ storage, rng: mulberry32(71), reducedMotion: () => true })
    session.tapDigit('6')
    const raw = storage.getItem(STORAGE_KEY)
    createAppSession({ storage, rng: mulberry32(72) })
    expect(storage.getItem(STORAGE_KEY)).toBe(raw)
  })
})

describe('跷跷板会话', () => {
  function typeUnknown(session: ReturnType<typeof createAppSession>, value: number) {
    for (const d of String(value)) session.seesawTapDigit(d)
  }

  it('三玩法可互切并保留输入', () => {
    const storage = memoryStorage()
    const session = createAppSession({ storage, rng: mulberry32(80), reducedMotion: () => true })
    session.tapDigit('3')
    session.switchPlay('seesaw')
    expect(session.state.view).toBe('seesaw')
    expect(session.state.seesaw?.problems).toHaveLength(10)
    const firstRight = session.state.seesaw!.right
    typeUnknown(session, 1)
    expect(session.state.seesaw?.right).toBe(firstRight)
    session.switchPlay('bowl')
    expect(session.state.view).toBe('bowl')
    session.switchPlay('practice')
    expect(session.state.view).toBe('practice')
    expect(session.state.input).toBe('3')
    session.switchPlay('seesaw')
    expect(session.state.view).toBe('seesaw')
    expect(session.state.seesaw?.input).toBe('1')
    session.switchPlay('seesaw')
    expect(session.state.seesaw?.input).toBe('1')
    const restored = createAppSession({ storage, rng: mulberry32(81), reducedMotion: () => true })
    expect(restored.state.view).toBe('seesaw')
    restored.switchPlay('practice')
    expect(restored.state.input).toBe('3')
    restored.switchPlay('bowl')
    expect(restored.state.bowl).toBeTruthy()
  })

  it('错答停错误倾角后还原；超过 10 不改盘；0 变化必须提交', () => {
    const clocks = instantDelay()
    const session = createAppSession({
      storage: memoryStorage(),
      rng: mulberry32(82),
      reducedMotion: () => true,
      delay: clocks.delay,
      cancelDelay: clocks.cancelDelay,
    })
    session.openSeesaw()
    const play = session.state.seesaw!
    play.problems[0] = { a: 3, b: 4, op: '+', answer: 7 }
    play.right = 3
    typeUnknown(session, 2)
    session.seesawTapConfirm()
    expect(play.right).toBe(3)
    expect(play.wrongOnce[0]).toBe(true)
    expect(play.input).toBe('')
    typeUnknown(session, 8)
    session.seesawTapConfirm()
    expect(play.right).toBe(3)
    play.problems[0] = { a: 5, b: 0, op: '+', answer: 5 }
    play.right = 5
    session.seesawTapConfirm()
    expect(play.index).toBe(0)
    expect(play.settled).toBe(false)
    typeUnknown(session, 0)
    session.seesawTapConfirm()
    expect(play.index).toBe(1)
  })

  it('完成十题统计只加一次；刷新完成页不加；再玩写 1/10', () => {
    const storage = memoryStorage()
    const clocks = instantDelay()
    const session = createAppSession({
      storage,
      rng: mulberry32(83),
      reducedMotion: () => true,
      delay: clocks.delay,
      cancelDelay: clocks.cancelDelay,
    })
    session.openSeesaw()
    while (!session.state.seesaw?.settled) {
      const play = session.state.seesaw!
      const unknown = play.problems[play.index]!.b
      for (const d of String(unknown)) session.seesawTapDigit(d)
      session.seesawTapConfirm()
    }
    expect(session.state.view).toBe('seesawComplete')
    expect(session.state.stats.seesawRoundsCompleted).toBe(1)
    expect(session.state.stats.roundsCompleted).toBe(0)
    const again = createAppSession({ storage, rng: mulberry32(84), reducedMotion: () => true })
    expect(again.state.view).toBe('seesawComplete')
    expect(again.state.stats.seesawRoundsCompleted).toBe(1)
    const third = createAppSession({ storage, rng: mulberry32(85), reducedMotion: () => true })
    expect(third.state.stats.seesawRoundsCompleted).toBe(1)
    third.anotherSeesaw()
    expect(third.state.view).toBe('seesaw')
    expect(third.state.seesaw?.index).toBe(0)
    expect(JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}').play.view).toBe('seesaw')
  })

  it('正确动画中刷新已到下一题；错误动画中刷新回原题', () => {
    const storage = memoryStorage()
    const timer = mockDelay()
    const session = createAppSession({
      storage,
      rng: mulberry32(86),
      reducedMotion: () => false,
      delay: timer.delay,
      cancelDelay: timer.cancel,
    })
    session.openSeesaw()
    const play = session.state.seesaw!
    play.problems = [
      { a: 3, b: 4, op: '+', answer: 7 },
      { a: 1, b: 2, op: '+', answer: 3 },
      { a: 2, b: 2, op: '+', answer: 4 },
      { a: 4, b: 1, op: '+', answer: 5 },
      { a: 0, b: 3, op: '+', answer: 3 },
      { a: 5, b: 1, op: '+', answer: 6 },
      { a: 6, b: 2, op: '+', answer: 8 },
      { a: 2, b: 5, op: '+', answer: 7 },
      { a: 1, b: 1, op: '+', answer: 2 },
      { a: 3, b: 3, op: '+', answer: 6 },
    ]
    play.right = 3
    for (const d of '4') session.seesawTapDigit(d)
    session.seesawTapConfirm()
    expect(play.motion).toBe('level')
    expect(play.index).toBe(0)
    const afterOk = createAppSession({ storage, rng: mulberry32(87), reducedMotion: () => true })
    expect(afterOk.state.seesaw?.index).toBe(1)
    expect(afterOk.state.seesaw?.motion).toBe('idle')

    const timer2 = mockDelay()
    const wrong = createAppSession({
      storage,
      rng: mulberry32(88),
      reducedMotion: () => false,
      delay: timer2.delay,
      cancelDelay: timer2.cancel,
    })
    const w = wrong.state.seesaw!
    w.right = 1
    wrong.seesawTapDigit('9')
    wrong.seesawTapConfirm()
    expect(w.motion).toBe('hold')
    const afterBad = createAppSession({ storage, rng: mulberry32(89), reducedMotion: () => true })
    expect(afterBad.state.seesaw?.index).toBe(1)
    expect(afterBad.state.seesaw?.right).toBe(1)
    expect(afterBad.state.seesaw?.motion).toBe('idle')
  })

  function tenAdd() {
    return [
      { a: 3, b: 4, op: '+' as const, answer: 7 },
      { a: 1, b: 2, op: '+' as const, answer: 3 },
      { a: 2, b: 2, op: '+' as const, answer: 4 },
      { a: 4, b: 1, op: '+' as const, answer: 5 },
      { a: 0, b: 3, op: '+' as const, answer: 3 },
      { a: 5, b: 1, op: '+' as const, answer: 6 },
      { a: 6, b: 2, op: '+' as const, answer: 8 },
      { a: 2, b: 5, op: '+' as const, answer: 7 },
      { a: 1, b: 1, op: '+' as const, answer: 2 },
      { a: 3, b: 3, op: '+' as const, answer: 6 },
    ]
  }

  it('答对先回平再庆祝停留后下一题；重复确认无效', () => {
    const timer = mockDelay()
    const session = createAppSession({
      storage: memoryStorage(),
      rng: mulberry32(102),
      reducedMotion: () => false,
      delay: timer.delay,
      cancelDelay: timer.cancel,
    })
    session.openSeesaw()
    const play = session.state.seesaw!
    play.problems = tenAdd()
    play.right = 3
    session.seesawTapDigit('4')
    session.seesawTapConfirm()
    expect(play.motion).toBe('level')
    expect(play.right).toBe(7)
    expect(timer.waits.at(-1)).toBe(SEESAW_LEVEL_MS)
    session.seesawTapConfirm()
    expect(play.motion).toBe('level')
    expect(play.index).toBe(0)
    timer.fire()
    expect(play.motion).toBe('cheer')
    expect(play.index).toBe(0)
    expect(play.right).toBe(7)
    expect(timer.waits.at(-1)).toBe(SEESAW_CELEBRATE_MS)
    session.seesawTapDigit('9')
    session.seesawTapConfirm()
    expect(play.motion).toBe('cheer')
    expect(play.input).toBe('')
    timer.fire()
    expect(play.index).toBe(1)
    expect(play.motion).toBe('idle')
    expect(play.input).toBe('')
  })

  it('答错保持错误倾角后轻停再还原清输入', () => {
    const timer = mockDelay()
    const session = createAppSession({
      storage: memoryStorage(),
      rng: mulberry32(103),
      reducedMotion: () => false,
      delay: timer.delay,
      cancelDelay: timer.cancel,
    })
    session.openSeesaw()
    const play = session.state.seesaw!
    play.problems = tenAdd()
    play.right = 3
    session.seesawTapDigit('2')
    session.seesawTapConfirm()
    expect(play.motion).toBe('hold')
    expect(play.right).toBe(5)
    expect(play.input).toBe('')
    expect(timer.waits.at(-1)).toBe(SEESAW_HOLD_MS)
    session.seesawTapConfirm()
    expect(play.motion).toBe('hold')
    expect(play.right).toBe(5)
    timer.fire()
    expect(play.motion).toBe('idle')
    expect(play.right).toBe(3)
    expect(play.input).toBe('')
    expect(play.index).toBe(0)
  })

  it('减弱动效仍先显示庆祝再进下一题', () => {
    const timer = mockDelay()
    const session = createAppSession({
      storage: memoryStorage(),
      rng: mulberry32(104),
      reducedMotion: () => true,
      delay: timer.delay,
      cancelDelay: timer.cancel,
    })
    session.openSeesaw()
    const play = session.state.seesaw!
    play.problems = tenAdd()
    play.right = 3
    session.seesawTapDigit('4')
    session.seesawTapConfirm()
    expect(play.motion).toBe('cheer')
    expect(play.index).toBe(0)
    expect(timer.waits.at(-1)).toBe(SEESAW_CELEBRATE_MS)
    timer.fire()
    expect(play.index).toBe(1)
    expect(play.motion).toBe('idle')
  })

  it('庆祝中切走会收尾，不错丢题不双计', () => {
    const storage = memoryStorage()
    const timer = mockDelay()
    const session = createAppSession({
      storage,
      rng: mulberry32(105),
      reducedMotion: () => false,
      delay: timer.delay,
      cancelDelay: timer.cancel,
    })
    session.switchPlay('seesaw')
    const play = session.state.seesaw!
    play.problems = tenAdd()
    play.right = 3
    session.seesawTapDigit('4')
    session.seesawTapConfirm()
    timer.fire()
    expect(play.motion).toBe('cheer')
    session.switchPlay('practice')
    expect(session.state.view).toBe('practice')
    expect(session.state.seesaw?.index).toBe(1)
    expect(session.state.seesaw?.motion).toBe('idle')
    expect(session.state.stats.seesawRoundsCompleted).toBe(0)
    const restored = createAppSession({ storage, rng: mulberry32(106), reducedMotion: () => true })
    expect(restored.state.seesaw?.index).toBe(1)
    expect(restored.state.stats.seesawRoundsCompleted).toBe(0)
  })

  it('末题庆祝后结算一次；刷新完成页不双计', () => {
    const storage = memoryStorage()
    const timer = mockDelay()
    const session = createAppSession({
      storage,
      rng: mulberry32(107),
      reducedMotion: () => false,
      delay: timer.delay,
      cancelDelay: timer.cancel,
    })
    session.openSeesaw()
    const play = session.state.seesaw!
    play.problems = tenAdd()
    play.index = 9
    play.right = 3
    session.seesawTapDigit('3')
    session.seesawTapConfirm()
    expect(play.motion).toBe('level')
    timer.fire()
    expect(play.motion).toBe('cheer')
    expect(play.settled).toBe(false)
    expect(session.state.view).toBe('seesaw')
    expect(session.state.stats.seesawRoundsCompleted).toBe(0)
    session.seesawTapConfirm()
    expect(play.motion).toBe('cheer')
    timer.fire()
    expect(session.state.view).toBe('seesawComplete')
    expect(session.state.stats.seesawRoundsCompleted).toBe(1)
    const again = createAppSession({ storage, rng: mulberry32(108), reducedMotion: () => true })
    expect(again.state.view).toBe('seesawComplete')
    expect(again.state.stats.seesawRoundsCompleted).toBe(1)
  })

  it('设置改模式未退出刷新：新开算术和盖碗，跷跷板留下', () => {
    const storage = memoryStorage()
    const session = createAppSession({ storage, rng: mulberry32(90), reducedMotion: () => true })
    session.openSeesaw()
    const seesawInput = session.state.seesaw!.problems[0]!.op
    session.seesawTapDigit('1')
    session.openBowl()
    session.openSettings()
    session.setMode('add')
    const disk = JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}')
    expect(disk.mode).toBe('add')
    expect(disk.play.practice.problems.every((item: { op: string }) => item.op === '+')).toBe(true)
    expect(disk.play.bowl.problems.every((item: { op: string }) => item.op === '+')).toBe(true)
    expect(disk.play.seesaw.input).toBe('1')
    expect(disk.play.seesaw.problems[0].op).toBe(seesawInput)
    expect(disk.play.view).toBe('bowl')
    const again = createAppSession({ storage, rng: mulberry32(91), reducedMotion: () => true })
    expect(again.state.view).toBe('bowl')
    expect(again.state.bowl?.problems.every((item) => item.op === '+')).toBe(true)
    expect(again.state.seesaw?.input).toBe('1')
  })

  it('未完成跷跷板算更新进度；完成页不算', () => {
    const storage = memoryStorage()
    const clocks = instantDelay()
    const session = createAppSession({
      storage,
      rng: mulberry32(93),
      reducedMotion: () => true,
      delay: clocks.delay,
      cancelDelay: clocks.cancelDelay,
    })
    session.openSeesaw()
    expect(hasBusyProgress(session.state)).toBe(false)
    session.seesawTapDigit('1')
    expect(hasBusyProgress(session.state)).toBe(true)
    session.openSettings()
    expect(hasBusyProgress(session.state)).toBe(true)
    session.closeSettings()
    while (!session.state.seesaw?.settled) {
      const play = session.state.seesaw!
      for (const d of String(play.problems[play.index]!.b)) session.seesawTapDigit(d)
      session.seesawTapConfirm()
    }
    expect(session.state.view).toBe('seesawComplete')
    expect(hasBusyProgress(session.state)).toBe(false)
  })

  it('v2 存档升 v5 保留算术，跷跷板和盖碗从空开始', () => {
    const storage = memoryStorage()
    const session = createAppSession({ storage, rng: mulberry32(94), reducedMotion: () => true })
    session.tapDigit('4')
    const raw = JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}') as Record<string, unknown> & {
      play: Record<string, unknown>
    }
    raw.version = 2
    delete raw.seesawRoundsCompleted
    delete raw.seesawFirstTryCorrect
    delete raw.seesawHintCount
    delete raw.play.seesaw
    storage.setItem(STORAGE_KEY, JSON.stringify(raw))
    const again = createAppSession({ storage, rng: mulberry32(95), reducedMotion: () => true })
    expect(again.state.view).toBe('practice')
    expect(again.state.seesaw).toBeNull()
    expect(again.state.bowl).toBeNull()
    expect(again.state.stats.seesawRoundsCompleted).toBe(0)
    expect(again.state.stats.bowlRoundsCompleted).toBe(0)
    expect(again.state.input).toBe('4')
    again.openSeesaw()
    expect(again.state.view).toBe('seesaw')
    const saved = JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}')
    expect(saved.version).toBe(5)
    expect(saved.play.practice.input).toBe('4')
  })

  it('完成页互切不重开不双计；再来一次才新开；同玩法选择无效', () => {
    const storage = memoryStorage()
    const clocks = instantDelay()
    const session = createAppSession({
      storage,
      rng: mulberry32(96),
      reducedMotion: () => true,
      delay: clocks.delay,
      cancelDelay: clocks.cancelDelay,
    })
    session.switchPlay('seesaw')
    while (!session.state.seesaw?.settled) {
      const play = session.state.seesaw!
      for (const d of String(play.problems[play.index]!.b)) session.seesawTapDigit(d)
      session.seesawTapConfirm()
    }
    expect(session.state.view).toBe('seesawComplete')
    expect(session.state.stats.seesawRoundsCompleted).toBe(1)
    session.switchPlay('seesaw')
    expect(session.state.view).toBe('seesawComplete')
    session.switchPlay('practice')
    session.switchPlay('seesaw')
    expect(session.state.view).toBe('seesawComplete')
    expect(session.state.stats.seesawRoundsCompleted).toBe(1)
    const again = createAppSession({ storage, rng: mulberry32(97), reducedMotion: () => true })
    expect(again.state.view).toBe('seesawComplete')
    again.switchPlay('bowl')
    expect(again.state.view).toBe('bowl')
    again.switchPlay('seesaw')
    expect(again.state.view).toBe('seesawComplete')
    expect(again.state.stats.seesawRoundsCompleted).toBe(1)
    again.anotherSeesaw()
    expect(again.state.view).toBe('seesaw')
    expect(again.state.seesaw?.index).toBe(0)
    expect(again.state.seesaw?.settled).toBe(false)
  })

  it('动画中切走会收尾，不错丢题不双计', () => {
    const storage = memoryStorage()
    const timer = mockDelay()
    const session = createAppSession({
      storage,
      rng: mulberry32(98),
      reducedMotion: () => false,
      delay: timer.delay,
      cancelDelay: timer.cancel,
    })
    session.switchPlay('seesaw')
    const play = session.state.seesaw!
    play.problems = [
      { a: 3, b: 4, op: '+', answer: 7 },
      { a: 1, b: 2, op: '+', answer: 3 },
      { a: 2, b: 2, op: '+', answer: 4 },
      { a: 4, b: 1, op: '+', answer: 5 },
      { a: 0, b: 3, op: '+', answer: 3 },
      { a: 5, b: 1, op: '+', answer: 6 },
      { a: 6, b: 2, op: '+', answer: 8 },
      { a: 2, b: 5, op: '+', answer: 7 },
      { a: 1, b: 1, op: '+', answer: 2 },
      { a: 3, b: 3, op: '+', answer: 6 },
    ]
    play.right = 3
    session.seesawTapDigit('4')
    session.seesawTapConfirm()
    expect(play.motion).toBe('level')
    session.switchPlay('practice')
    expect(session.state.view).toBe('practice')
    expect(session.state.seesaw?.index).toBe(1)
    expect(session.state.seesaw?.motion).toBe('idle')
    session.switchPlay('seesaw')
    expect(session.state.view).toBe('seesaw')
    expect(session.state.seesaw?.index).toBe(1)
    const restored = createAppSession({ storage, rng: mulberry32(99), reducedMotion: () => true })
    expect(restored.state.seesaw?.index).toBe(1)
    expect(restored.state.stats.seesawRoundsCompleted).toBe(0)
  })

  it('设置返回完成页；完成算术切其他玩法再回来仍是完成页', () => {
    const storage = memoryStorage()
    const session = createAppSession({ storage, rng: mulberry32(100), reducedMotion: () => true })
    while (!session.state.settled) {
      const problem = session.state.problems[session.state.index]!
      session.state.input = String(problem.answer)
      session.tapConfirm()
    }
    expect(session.state.view).toBe('complete')
    expect(session.state.stats.roundsCompleted).toBe(1)
    session.openSettings()
    session.closeSettings()
    expect(session.state.view).toBe('complete')
    session.switchPlay('seesaw')
    session.switchPlay('practice')
    expect(session.state.view).toBe('complete')
    expect(session.state.stats.roundsCompleted).toBe(1)
    const again = createAppSession({ storage, rng: mulberry32(101) })
    expect(again.state.view).toBe('complete')
    expect(again.state.stats.roundsCompleted).toBe(1)
  })
})

describe('盖碗会话', () => {
  function typeHidden(session: ReturnType<typeof createAppSession>, value: number) {
    for (const d of String(value)) session.bowlTapDigit(d)
  }

  it('多玩法互切保留进度；盖碗选数不揭盖', () => {
    const storage = memoryStorage()
    const session = createAppSession({ storage, rng: mulberry32(110), reducedMotion: () => true })
    session.tapDigit('3')
    session.switchPlay('bowl')
    expect(session.state.view).toBe('bowl')
    expect(session.state.bowl?.problems).toHaveLength(10)
    expect(session.state.bowl?.motion).toBe('idle')
    typeHidden(session, 1)
    expect(session.state.bowl?.input).toBe('1')
    expect(session.state.bowl?.motion).toBe('idle')
    session.switchPlay('seesaw')
    session.seesawTapDigit('2')
    session.switchPlay('frog')
    session.switchPlay('practice')
    expect(session.state.input).toBe('3')
    session.switchPlay('bowl')
    expect(session.state.bowl?.input).toBe('1')
    const restored = createAppSession({ storage, rng: mulberry32(111), reducedMotion: () => true })
    expect(restored.state.view).toBe('bowl')
    expect(restored.state.bowl?.input).toBe('1')
    restored.switchPlay('practice')
    expect(restored.state.input).toBe('3')
    restored.switchPlay('seesaw')
    expect(restored.state.seesaw?.input).toBe('2')
  })

  function fireIntro(timer: { fire: () => void }) {
    timer.fire()
    timer.fire()
  }

  it('答对庆祝后进下一题；错答晃完仍是原题', () => {
    const storage = memoryStorage()
    const timer = mockDelay()
    const session = createAppSession({
      storage,
      rng: mulberry32(112),
      reducedMotion: () => false,
      delay: timer.delay,
      cancelDelay: timer.cancel,
    })
    session.switchPlay('bowl')
    const play = session.state.bowl!
    expect(play.intro).toBe('bounce')
    play.problems = [
      { a: 3, b: 5, op: '+', answer: 8 },
      { a: 1, b: 2, op: '+', answer: 3 },
      { a: 2, b: 2, op: '+', answer: 4 },
      { a: 4, b: 1, op: '+', answer: 5 },
      { a: 0, b: 3, op: '+', answer: 3 },
      { a: 5, b: 0, op: '+', answer: 5 },
      { a: 6, b: 2, op: '+', answer: 8 },
      { a: 2, b: 5, op: '+', answer: 7 },
      { a: 1, b: 1, op: '+', answer: 2 },
      { a: 3, b: 3, op: '+', answer: 6 },
    ]
    session.bowlTapDigit('5')
    session.bowlTapConfirm()
    expect(play.motion).toBe('idle')
    expect(play.intro).toBe('bounce')
    fireIntro(timer)
    expect(play.intro).toBe('')
    session.bowlTapConfirm()
    expect(play.motion).toBe('cheer')
    timer.fire()
    expect(play.index).toBe(1)
    expect(play.motion).toBe('idle')
    expect(play.intro).toBe('bounce')
    fireIntro(timer)
    session.bowlTapDigit('9')
    session.bowlTapConfirm()
    expect(play.motion).toBe('shake')
    expect(play.index).toBe(1)
    timer.fire()
    expect(play.index).toBe(1)
    expect(play.motion).toBe('idle')
    expect(play.intro).toBe('')
    expect(play.input).toBe('')
  })

  it('庆祝中切换/刷新不丢题不双计；完成页切回不重开', () => {
    const storage = memoryStorage()
    const timer = mockDelay()
    const session = createAppSession({
      storage,
      rng: mulberry32(113),
      reducedMotion: () => false,
      delay: timer.delay,
      cancelDelay: timer.cancel,
    })
    session.switchPlay('bowl')
    const play = session.state.bowl!
    play.problems = [
      { a: 3, b: 5, op: '+', answer: 8 },
      { a: 1, b: 2, op: '+', answer: 3 },
      { a: 2, b: 2, op: '+', answer: 4 },
      { a: 4, b: 1, op: '+', answer: 5 },
      { a: 0, b: 3, op: '+', answer: 3 },
      { a: 5, b: 0, op: '+', answer: 5 },
      { a: 6, b: 2, op: '+', answer: 8 },
      { a: 2, b: 5, op: '+', answer: 7 },
      { a: 1, b: 1, op: '+', answer: 2 },
      { a: 3, b: 3, op: '+', answer: 6 },
    ]
    fireIntro(timer)
    session.bowlTapDigit('5')
    session.bowlTapConfirm()
    expect(play.motion).toBe('cheer')
    session.switchPlay('practice')
    expect(session.state.bowl?.index).toBe(1)
    expect(session.state.bowl?.motion).toBe('idle')
    expect(session.state.stats.bowlRoundsCompleted).toBe(0)
    const clocks = instantDelay()
    const mid = createAppSession({
      storage,
      rng: mulberry32(114),
      reducedMotion: () => true,
      delay: clocks.delay,
      cancelDelay: clocks.cancelDelay,
    })
    expect(mid.state.bowl?.index).toBe(1)
    mid.switchPlay('bowl')
    while (!mid.state.bowl?.settled) {
      const current = mid.state.bowl!
      for (const d of String(current.problems[current.index]!.b)) mid.bowlTapDigit(d)
      mid.bowlTapConfirm()
    }
    expect(mid.state.view).toBe('bowlComplete')
    expect(mid.state.stats.bowlRoundsCompleted).toBe(1)
    const sticker = mid.state.stickers.bowl
    mid.switchPlay('practice')
    mid.switchPlay('bowl')
    expect(mid.state.view).toBe('bowlComplete')
    expect(mid.state.stickers.bowl).toBe(sticker)
    expect(mid.state.stats.bowlRoundsCompleted).toBe(1)
    const again = createAppSession({ storage, rng: mulberry32(115), reducedMotion: () => true })
    expect(again.state.view).toBe('bowlComplete')
    expect(again.state.stickers.bowl).toBe(sticker)
    expect(again.state.stats.bowlRoundsCompleted).toBe(1)
    expect(again.state.stickerBag.next).toBe(1)
  })

  it('v3 未完成玩法升 v5 后盖碗新开，另两局仍在', () => {
    const storage = memoryStorage()
    const session = createAppSession({ storage, rng: mulberry32(116), reducedMotion: () => true })
    session.tapDigit('7')
    session.switchPlay('seesaw')
    session.seesawTapDigit('2')
    const raw = JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}') as Record<string, unknown> & {
      play: Record<string, unknown>
    }
    raw.version = 3
    delete raw.bowlRoundsCompleted
    delete raw.bowlFirstTryCorrect
    delete raw.bowlHintCount
    delete raw.play.bowl
    delete raw.play.bowlSticker
    storage.setItem(STORAGE_KEY, JSON.stringify(raw))
    const loaded = createAppSession({ storage, rng: mulberry32(117), reducedMotion: () => true })
    expect(loaded.state.seesaw?.input).toBe('2')
    loaded.switchPlay('practice')
    expect(loaded.state.input).toBe('7')
    expect(loaded.state.bowl).toBeNull()
    loaded.switchPlay('bowl')
    expect(loaded.state.view).toBe('bowl')
    expect(loaded.state.bowl?.index).toBe(0)
    const saved = JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}')
    expect(saved.version).toBe(5)
    expect(saved.play.practice.input).toBe('7')
    expect(saved.play.seesaw.input).toBe('2')
    expect(saved.play.bowl.problems).toHaveLength(10)
  })

  it('减弱动效直接 idle；开场中切走或刷新不重播', () => {
    const quiet = createAppSession({
      storage: memoryStorage(),
      rng: mulberry32(119),
      reducedMotion: () => true,
    })
    quiet.switchPlay('bowl')
    expect(quiet.state.bowl?.intro).toBe('')
    expect(quiet.state.bowl?.motion).toBe('idle')

    const storage = memoryStorage()
    const timer = mockDelay()
    const session = createAppSession({
      storage,
      rng: mulberry32(120),
      reducedMotion: () => false,
      delay: timer.delay,
      cancelDelay: timer.cancel,
    })
    session.switchPlay('bowl')
    expect(session.state.bowl?.intro).toBe('bounce')
    const bouncing = JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}')
    expect(bouncing.play.bowl.intro).toBe('')
    expect(bouncing.play.bowl.motion).toBe('idle')
    session.switchPlay('practice')
    expect(session.state.bowl?.intro).toBe('')
    session.switchPlay('bowl')
    expect(session.state.bowl?.intro).toBe('')
    expect(session.state.bowl?.index).toBe(0)

    const restored = createAppSession({
      storage,
      rng: mulberry32(121),
      reducedMotion: () => false,
    })
    expect(restored.state.view).toBe('bowl')
    expect(restored.state.bowl?.intro).toBe('')
    expect(restored.state.bowl?.motion).toBe('idle')
  })

  it('0.6.11 的 v4 盖碗局读成已扣好，不重播开场', () => {
    const storage = memoryStorage()
    const seed = createAppSession({ storage, rng: mulberry32(122), reducedMotion: () => true })
    seed.switchPlay('bowl')
    seed.bowlTapDigit('4')
    const raw = JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}') as {
      play: { bowl: Record<string, unknown> }
    }
    delete raw.play.bowl.intro
    storage.setItem(STORAGE_KEY, JSON.stringify(raw))
    const loaded = createAppSession({ storage, rng: mulberry32(123), reducedMotion: () => false })
    expect(loaded.state.view).toBe('bowl')
    expect(loaded.state.bowl?.intro).toBe('')
    expect(loaded.state.bowl?.input).toBe('4')
    expect(loaded.state.bowl?.motion).toBe('idle')
    expect(loaded.state.bowl?.problems).toHaveLength(10)
    expect(JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}').version).toBe(5)
    expect(STORAGE_KEY).toBe('idea10Nb.v1')
  })

  it('点总数只记提示、不改输入和盘面', () => {
    const spoken: string[] = []
    const session = createAppSession({
      storage: memoryStorage(),
      rng: mulberry32(118),
      reducedMotion: () => true,
      synth: {
        getVoices: () => [{ lang: 'zh-CN', name: 'test' }],
        cancel() {},
        speak(utterance) {
          spoken.push(utterance.text)
        },
      },
    })
    session.switchPlay('bowl')
    const play = session.state.bowl!
    play.problems[0] = { a: 3, b: 5, op: '+', answer: 8 }
    session.bowlTapDigit('4')
    session.bowlHelp()
    expect(play.hintThisRound).toBe(1)
    expect(play.input).toBe('4')
    expect(play.motion).toBe('idle')
    expect(spoken).toEqual(['八'])
    session.bowlHelp()
    expect(play.hintThisRound).toBe(1)
  })
})

describe('贴纸奖励', () => {
  function instant() {
    return instantDelay()
  }

  function makeSession(storage = memoryStorage(), seed = 201) {
    const delay = instant()
    return createAppSession({
      storage,
      rng: mulberry32(seed),
      reducedMotion: () => true,
      delay: delay.delay,
      cancelDelay: delay.cancelDelay,
    })
  }

  function awardOf(session: ReturnType<typeof createAppSession>) {
    if (session.state.view === 'complete') return session.state.stickers.practice
    if (session.state.view === 'seesawComplete') return session.state.stickers.seesaw
    if (session.state.view === 'bowlComplete') return session.state.stickers.bowl
    throw new Error(session.state.view)
  }

  function finishPlay(session: ReturnType<typeof createAppSession>, kind: 'practice' | 'bowl' | 'seesaw') {
    if (kind === 'practice') {
      session.switchPlay('practice')
      if (session.state.view === 'complete') session.anotherRound()
      finishRound(session)
      return
    }
    if (kind === 'bowl') {
      session.switchPlay('bowl')
      if (session.state.view === 'bowlComplete') session.anotherBowl()
      while (session.state.view === 'bowl') {
        const play = session.state.bowl!
        const problem = play.problems[play.index]
        if (!problem) throw new Error('no bowl problem')
        for (const digit of String(problem.b)) session.bowlTapDigit(digit)
        session.bowlTapConfirm()
      }
      return
    }
    session.switchPlay('seesaw')
    if (session.state.view === 'seesawComplete') session.anotherSeesaw()
    while (session.state.view === 'seesaw') {
      const play = session.state.seesaw!
      const problem = play.problems[play.index]
      if (!problem) throw new Error('no seesaw problem')
      for (const digit of String(problem.b)) session.seesawTapDigit(digit)
      session.seesawTapConfirm()
    }
  }

  it('三玩法合计连续 25 次结算 25 个 ID 不重复，第 26 次开新轮', () => {
    const session = makeSession()
    const kinds = ['practice', 'bowl', 'seesaw'] as const
    const ids: string[] = []
    for (let i = 0; i < 25; i += 1) {
      finishPlay(session, kinds[i % 3]!)
      ids.push(awardOf(session))
    }
    expect(ids).toHaveLength(25)
    expect(new Set(ids).size).toBe(25)
    expect(session.state.stickerBag.next).toBe(25)
    finishPlay(session, 'practice')
    expect(session.state.stickerBag.next).toBe(1)
    expect(ids).toContain(awardOf(session))
    expect(session.state.stats.roundsCompleted).toBe(10)
    expect(session.state.stats.bowlRoundsCompleted).toBe(8)
    expect(session.state.stats.seesawRoundsCompleted).toBe(8)
  })

  it('跨刷新续抽同一袋；完成页互切不消耗', () => {
    const storage = memoryStorage()
    const first = makeSession(storage, 202)
    finishPlay(first, 'practice')
    const one = first.state.stickers.practice
    finishPlay(first, 'bowl')
    const two = first.state.stickers.bowl
    expect(one).not.toBe(two)
    expect(first.state.stickerBag.next).toBe(2)
    first.switchPlay('practice')
    expect(first.state.view).toBe('complete')
    expect(first.state.stickers.practice).toBe(one)
    first.switchPlay('bowl')
    expect(first.state.view).toBe('bowlComplete')
    expect(first.state.stickers.bowl).toBe(two)
    expect(first.state.stickerBag.next).toBe(2)
    const again = makeSession(storage, 203)
    expect(again.state.stickerBag.next).toBe(2)
    expect(again.state.stickerBag.order).toEqual(first.state.stickerBag.order)
    finishPlay(again, 'seesaw')
    expect(again.state.stickers.seesaw).toBe(first.state.stickerBag.order[2])
    expect(again.state.stickerBag.next).toBe(3)
    expect(again.state.stats.roundsCompleted).toBe(1)
    expect(again.state.stats.bowlRoundsCompleted).toBe(1)
    expect(again.state.stats.seesawRoundsCompleted).toBe(1)
  })

  it('有提示或错答仍发一枚，重复结算不加次数不换图', () => {
    const session = makeSession()
    session.toggleHint()
    session.tapDigit('9')
    session.tapConfirm()
    finishRound(session)
    const id = session.state.stickers.practice
    expect(id).toBeTruthy()
    expect(session.state.stats.stickerCount).toBe(1)
    session.tapConfirm()
    session.anotherRound()
    expect(session.state.view).toBe('practice')
    expect(session.state.stats.stickerCount).toBe(1)
  })

  it('末题庆祝中刷新只发一次', () => {
    const storage = memoryStorage()
    const timer = mockDelay()
    const session = createAppSession({
      storage,
      rng: mulberry32(204),
      reducedMotion: () => false,
      delay: timer.delay,
      cancelDelay: timer.cancel,
    })
    session.openSeesaw()
    const play = session.state.seesaw!
    play.index = 9
    const problem = play.problems[9]!
    play.right = problem.a
    for (const digit of String(problem.b)) session.seesawTapDigit(digit)
    session.seesawTapConfirm()
    expect(play.motion).toBe('level')
    expect(session.state.stats.seesawRoundsCompleted).toBe(0)
    const restored = createAppSession({
      storage,
      rng: mulberry32(205),
      reducedMotion: () => true,
    })
    expect(restored.state.view).toBe('seesawComplete')
    expect(restored.state.stats.seesawRoundsCompleted).toBe(1)
    expect(restored.state.stickers.seesaw).toBeTruthy()
    expect(restored.state.stickerBag.next).toBe(1)
    const third = createAppSession({ storage, rng: mulberry32(206), reducedMotion: () => true })
    expect(third.state.stats.seesawRoundsCompleted).toBe(1)
    expect(third.state.stickers.seesaw).toBe(restored.state.stickers.seesaw)
    expect(third.state.stickerBag.next).toBe(1)
  })

  it('0.6.8 旧完成档保留 emoji，历史 busTripsCompleted 统计仍保留且不消耗新袋', () => {
    const storage = memoryStorage()
    const seed = makeSession(storage, 207)
    seed.switchPlay('seesaw')
    seed.seesawTapDigit('1')
    const disk = JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}') as {
      play: {
        view: string
        practice: { settled: boolean; stickerEmoji: string; input: string; index: number }
        bus?: { settled: boolean; accounted: boolean }
        seesaw: { index: number; input: string; right: number; problems: { a: number }[] }
      }
      roundsCompleted: number
      busTripsCompleted: number
    }
    disk.play.view = 'complete'
    disk.play.practice.settled = true
    disk.play.practice.stickerEmoji = '🌸'
    disk.play.practice.input = ''
    disk.play.practice.index = 9
    disk.play.bus = { settled: true, accounted: true }
    disk.play.seesaw.index = 2
    disk.play.seesaw.input = '1'
    disk.play.seesaw.right = disk.play.seesaw.problems[2]!.a
    disk.roundsCompleted = 4
    disk.busTripsCompleted = 2
    delete (disk as { stickerBag?: unknown }).stickerBag
    storage.setItem(STORAGE_KEY, JSON.stringify(disk))
    const loaded = createAppSession({ storage, rng: mulberry32(208), reducedMotion: () => true })
    expect(loaded.state.view).toBe('complete')
    expect(loaded.state.stickers.practice).toBe('')
    expect(loaded.state.stickerEmoji).toBe('🌸')
    expect(loaded.state.seesaw?.index).toBe(2)
    expect(loaded.state.seesaw?.input).toBe('1')
    expect(loaded.state.stickerBag.next).toBe(0)
    expect(loaded.state.stickerBag.order).toEqual([])
    expect(loaded.state.stats.roundsCompleted).toBe(4)
    expect(loaded.state.stats.busTripsCompleted).toBe(2)
  })
})

describe('算式范围设置', () => {
  function withinTen(item: { a: number; b: number; answer: number }) {
    return item.a <= 10 && item.b <= 10 && item.answer <= 10
  }

  it('默认 10；改设置不改进行中算式；再来一次才用新 N', () => {
    const storage = memoryStorage()
    const session = createAppSession({ storage, rng: mulberry32(300), reducedMotion: () => true })
    const first = session.state.problems.map(problemKey)
    expect(session.state.stats.rangeMax).toBe(10)
    expect(session.state.problems.every(withinTen)).toBe(true)
    session.tapDigit('3')
    session.setRangeMax(50)
    expect(session.state.stats.rangeMax).toBe(50)
    expect(session.state.problems.map(problemKey)).toEqual(first)
    expect(session.state.input).toBe('3')
    expect(session.state.view).toBe('practice')
    session.setRangeMax('')
    expect(session.state.stats.rangeMax).toBe(10)
    session.setRangeMax(0)
    expect(session.state.stats.rangeMax).toBe(10)
    session.setRangeMax(-4)
    expect(session.state.stats.rangeMax).toBe(10)
    session.setRangeMax(12.6)
    expect(session.state.stats.rangeMax).toBe(13)
    session.setRangeMax(2000)
    expect(session.state.stats.rangeMax).toBe(999)
    session.setRangeMax(50)
    session.setRangeMax(5)
    session.tapDigit('0')
    expect(session.state.input).toBe('30')
    session.setRangeMax(50)
    finishRound(session)
    expect(session.state.stats.stickerCount).toBe(1)
    const bagNext = session.state.stickerBag.next
    session.anotherRound()
    expect(session.state.problems.some((item) => item.answer > 10 || item.a > 10)).toBe(true)
    expect(session.state.problems.every((item) => (item.op === '+' ? item.answer <= 50 : item.a <= 50))).toBe(
      true,
    )
    expect(session.state.stickerBag.next).toBe(bagNext)
  })

  it('跷跷板、盖碗新开仍 10 以内，不跟算式范围', () => {
    const storage = memoryStorage()
    const session = createAppSession({ storage, rng: mulberry32(301), reducedMotion: () => true })
    session.tapDigit('4')
    session.setRangeMax(50)
    expect(session.state.problems.every(withinTen)).toBe(true)
    expect(session.state.input).toBe('4')
    session.switchPlay('seesaw')
    expect(session.state.seesaw?.problems.every(withinTen)).toBe(true)
    session.switchPlay('bowl')
    expect(session.state.bowl?.problems.every(withinTen)).toBe(true)
    session.switchPlay('practice')
    expect(session.state.input).toBe('4')
    expect(session.state.problems.every(withinTen)).toBe(true)
    finishRound(session)
    session.anotherRound()
    expect(session.state.problems.some((item) => item.answer > 10 || item.a > 10)).toBe(true)
    session.switchPlay('seesaw')
    expect(session.state.seesaw?.problems.every(withinTen)).toBe(true)
    session.switchPlay('bowl')
    expect(session.state.bowl?.problems.every(withinTen)).toBe(true)
  })
})

describe('图形玩法新题不含 0', () => {
  const oldZeros = [
    { a: 5, b: 5, op: '-' as const, answer: 0 },
    { a: 0, b: 3, op: '+' as const, answer: 3 },
    { a: 4, b: 0, op: '+' as const, answer: 4 },
    { a: 2, b: 3, op: '+' as const, answer: 5 },
    { a: 8, b: 8, op: '-' as const, answer: 0 },
    { a: 1, b: 2, op: '+' as const, answer: 3 },
    { a: 6, b: 0, op: '-' as const, answer: 6 },
    { a: 7, b: 2, op: '-' as const, answer: 5 },
    { a: 3, b: 1, op: '-' as const, answer: 2 },
    { a: 9, b: 1, op: '+' as const, answer: 10 },
  ]

  function noneZero(items: Problem[]) {
    return items.every((item) => item.a > 0 && item.b > 0 && item.answer > 0 && !isZeroRelated(item))
  }

  it('跷跷板、小老鼠新开局 a、b、得数都不是 0；算式仍可出 0', () => {
    let sawPracticeZero = false
    for (let seed = 1; seed <= 80; seed += 1) {
      const session = createAppSession({
        storage: memoryStorage(),
        rng: mulberry32(seed),
        reducedMotion: () => true,
      })
      if (session.state.problems.some(isZeroRelated)) sawPracticeZero = true
      session.switchPlay('seesaw')
      expect(noneZero(session.state.seesaw!.problems)).toBe(true)
      expect(session.state.seesaw!.problems.some((item) => item.op === '+')).toBe(true)
      expect(session.state.seesaw!.problems.some((item) => item.op === '-')).toBe(true)
      session.switchPlay('bowl')
      expect(noneZero(session.state.bowl!.problems)).toBe(true)
      expect(session.state.bowl!.problems.some((item) => item.op === '+')).toBe(true)
      expect(session.state.bowl!.problems.some((item) => item.op === '-')).toBe(true)
    }
    expect(sawPracticeZero).toBe(true)
  })

  it('进行中旧局含 0 的题刷新后仍在，不会被改写', () => {
    const storage = memoryStorage()
    const session = createAppSession({
      storage,
      rng: mulberry32(401),
      reducedMotion: () => true,
    })
    session.switchPlay('seesaw')
    session.state.seesaw!.problems = oldZeros.map((item) => ({ ...item }))
    session.state.seesaw!.right = oldZeros[0]!.a
    session.seesawTapDigit('5')
    session.switchPlay('bowl')
    session.state.bowl!.problems = oldZeros.map((item) => ({ ...item }))
    session.bowlTapDigit('0')
    const mid = JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}') as {
      play: { seesaw: { problems: typeof oldZeros }; bowl: { problems: typeof oldZeros } }
    }
    expect(mid.play.seesaw.problems[0]).toEqual(oldZeros[0])
    expect(mid.play.bowl.problems[1]).toEqual(oldZeros[1])
    const restored = createAppSession({
      storage,
      rng: mulberry32(402),
      reducedMotion: () => true,
    })
    expect(restored.state.bowl?.problems).toEqual(oldZeros)
    restored.switchPlay('seesaw')
    expect(restored.state.seesaw?.problems).toEqual(oldZeros)
    restored.seesawTapDigit('5')
    const again = createAppSession({
      storage,
      rng: mulberry32(403),
      reducedMotion: () => true,
    })
    expect(again.state.seesaw?.problems).toEqual(oldZeros)
    again.switchPlay('bowl')
    expect(again.state.bowl?.problems).toEqual(oldZeros)
  })
})

describe('青蛙跳荷叶', () => {
  it('新局 10 题不含 0，加减都有，不跟算式范围', () => {
    const session = createAppSession({
      storage: memoryStorage(),
      rng: mulberry32(410),
      reducedMotion: () => true,
    })
    session.setRangeMax(50)
    session.switchPlay('frog')
    const problems = session.state.frog!.problems
    expect(problems).toHaveLength(10)
    expect(problems.every(isFrogProblem)).toBe(true)
    expect(problems.every((item, index) => index === 0 || item.a === problems[index - 1]!.answer)).toBe(true)
    expect(problems.some((item) => item.op === '+')).toBe(true)
    expect(problems.some((item) => item.op === '-')).toBe(true)
    expect(session.state.problems.every((item) => item.a <= 10 && item.answer <= 10)).toBe(true)
  })

  it('只加新局会换起点；进行中的不连续旧局不改题', () => {
    const adding = createAppSession({
      storage: memoryStorage(),
      rng: mulberry32(421),
      reducedMotion: () => true,
    })
    adding.setMode('add')
    adding.switchPlay('frog')
    const added = adding.state.frog!.problems
    expect(added.every((item) => item.op === '+')).toBe(true)
    expect(added.some((item, index) => index > 0 && item.a !== added[index - 1]!.answer)).toBe(true)
    const storage = memoryStorage()
    const session = createAppSession({
      storage,
      rng: mulberry32(423),
      reducedMotion: () => true,
    })
    session.switchPlay('frog')
    const stale = [
      { a: 1, b: 2, op: '+' as const, answer: 3 },
      { a: 8, b: 2, op: '-' as const, answer: 6 },
      { a: 3, b: 3, op: '+' as const, answer: 6 },
      { a: 6, b: 1, op: '+' as const, answer: 7 },
      { a: 9, b: 4, op: '-' as const, answer: 5 },
      { a: 2, b: 5, op: '+' as const, answer: 7 },
      { a: 7, b: 2, op: '-' as const, answer: 5 },
      { a: 4, b: 1, op: '+' as const, answer: 5 },
      { a: 10, b: 3, op: '-' as const, answer: 7 },
      { a: 5, b: 2, op: '-' as const, answer: 3 },
    ]
    const raw = JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}') as {
      play: { frog: { problems: typeof stale; index: number; pad: number } }
    }
    raw.play.frog.problems = stale
    raw.play.frog.index = 1
    raw.play.frog.pad = 8
    storage.setItem(STORAGE_KEY, JSON.stringify(raw))
    const loaded = createAppSession({
      storage,
      rng: mulberry32(422),
      reducedMotion: () => true,
    })
    expect(loaded.state.frog?.problems).toEqual(stale)
    expect(loaded.state.frog?.index).toBe(1)
    expect(loaded.state.frog?.pad).toBe(8)
    loaded.switchPlay('practice')
    loaded.switchPlay('frog')
    expect(loaded.state.frog?.problems).toEqual(stale)
    expect(loaded.state.frog?.index).toBe(1)
    loaded.openSettings()
    loaded.setMode('sub')
    loaded.closeSettings()
    expect(loaded.state.view).toBe('frog')
    expect(loaded.state.frog?.problems).toEqual(stale)
  })

  it('选荷叶不跳；答错回到起点仍本题；答对进入下一题', () => {
    const clocks = instantDelay()
    const session = createAppSession({
      storage: memoryStorage(),
      rng: mulberry32(411),
      reducedMotion: () => true,
      delay: clocks.delay,
      cancelDelay: clocks.cancelDelay,
    })
    session.switchPlay('frog')
    const play = session.state.frog!
    const problem = play.problems[0]!
    session.frogPick(problem.a)
    expect(play.picked).toBe(0)
    expect(play.pad).toBe(problem.a)
    const wrong = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].find((pad) => pad !== problem.a && pad !== problem.answer)!
    session.frogPick(wrong)
    expect(play.picked).toBe(wrong)
    expect(play.pad).toBe(problem.a)
    expect(play.motion).toBe('idle')
    session.frogJump()
    expect(play.index).toBe(0)
    expect(play.pad).toBe(problem.a)
    expect(play.picked).toBe(0)
    expect(play.motion).toBe('idle')
    expect(play.wrongOnce[0]).toBe(true)
    session.frogPick(problem.answer)
    session.frogJump()
    expect(play.index).toBe(1)
    expect(play.pad).toBe(play.problems[1]!.a)
    expect(play.picked).toBe(0)
    expect(play.motion).toBe('idle')
    expect(play.firstTryThisRound).toBe(0)
  })

  it('选中后刷新仍是本题；答对过程的存档已是下一题 idle', () => {
    const storage = memoryStorage()
    const timer = mockDelay()
    const session = createAppSession({
      storage,
      rng: mulberry32(412),
      reducedMotion: () => false,
      delay: timer.delay,
      cancelDelay: timer.cancel,
    })
    session.switchPlay('frog')
    const problem = session.state.frog!.problems[0]!
    session.frogPick(problem.answer)
    const held = createAppSession({
      storage,
      rng: mulberry32(413),
      reducedMotion: () => true,
    })
    expect(held.state.view).toBe('frog')
    expect(held.state.frog?.index).toBe(0)
    expect(held.state.frog?.picked).toBe(problem.answer)
    expect(held.state.frog?.pad).toBe(problem.a)
    expect(held.state.frog?.motion).toBe('idle')
    const jumper = createAppSession({
      storage,
      rng: mulberry32(419),
      reducedMotion: () => false,
      delay: timer.delay,
      cancelDelay: timer.cancel,
    })
    jumper.frogJump()
    expect(jumper.state.frog?.motion).toBe('hop')
    expect(jumper.state.frog?.index).toBe(0)
    const disk = JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}') as {
      play: { frog: { index: number; motion: string; picked: number } }
    }
    expect(disk.play.frog.motion).toBe('idle')
    expect(disk.play.frog.index).toBe(1)
    expect(disk.play.frog.picked).toBe(0)
    const restored = createAppSession({
      storage,
      rng: mulberry32(414),
      reducedMotion: () => true,
    })
    expect(restored.state.frog?.index).toBe(1)
    expect(restored.state.frog?.motion).toBe('idle')
    expect(restored.state.frog?.pad).toBe(restored.state.frog?.problems[1]!.a)
  })

  it('做完十题发一张贴纸，刷新不重复计次', () => {
    const storage = memoryStorage()
    const clocks = instantDelay()
    const session = createAppSession({
      storage,
      rng: mulberry32(415),
      reducedMotion: () => true,
      delay: clocks.delay,
      cancelDelay: clocks.cancelDelay,
    })
    session.switchPlay('frog')
    while (!session.state.frog?.settled) {
      const play = session.state.frog!
      session.frogPick(play.problems[play.index]!.answer)
      session.frogJump()
    }
    expect(session.state.view).toBe('frogComplete')
    expect(session.state.stats.frogRoundsCompleted).toBe(1)
    expect(session.state.stickers.frog).toBeTruthy()
    expect(session.state.stickerBag.next).toBe(1)
    const again = createAppSession({ storage, rng: mulberry32(416), reducedMotion: () => true })
    expect(again.state.view).toBe('frogComplete')
    expect(again.state.stats.frogRoundsCompleted).toBe(1)
    expect(again.state.stickers.frog).toBe(session.state.stickers.frog)
    again.switchPlay('practice')
    again.switchPlay('frog')
    expect(again.state.view).toBe('frogComplete')
    expect(again.state.stats.frogRoundsCompleted).toBe(1)
  })

  it('v4 档升到 v5，原玩法还在，青蛙从空开始', () => {
    const storage = memoryStorage()
    const session = createAppSession({ storage, rng: mulberry32(417), reducedMotion: () => true })
    session.tapDigit('4')
    session.switchPlay('seesaw')
    session.seesawTapDigit('2')
    const raw = JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}') as {
      version: number
      frogRoundsCompleted?: number
      play: { frog?: unknown; frogSticker?: unknown; seesaw: { input: string } }
    }
    raw.version = 4
    delete raw.frogRoundsCompleted
    delete raw.play.frog
    delete raw.play.frogSticker
    storage.setItem(STORAGE_KEY, JSON.stringify(raw))
    const loaded = createAppSession({ storage, rng: mulberry32(418), reducedMotion: () => true })
    expect(loaded.state.view).toBe('seesaw')
    expect(loaded.state.seesaw?.input).toBe('2')
    expect(loaded.state.frog).toBeNull()
    expect(loaded.state.stats.frogRoundsCompleted).toBe(0)
    loaded.switchPlay('practice')
    expect(loaded.state.input).toBe('4')
    loaded.switchPlay('frog')
    expect(loaded.state.frog?.problems.every(isFrogProblem)).toBe(true)
    const saved = JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}') as { version: number }
    expect(saved.version).toBe(5)
    loaded.openSettings()
    loaded.closeSettings()
    expect(loaded.state.view).toBe('frog')
  })
})
