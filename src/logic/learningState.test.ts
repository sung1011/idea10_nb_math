import { describe, expect, it } from 'vitest'
import { memoryStorage } from '../storage/appStorage'
import { clockKey, isClockProblem, makeClockRound, parseClockKey } from './clockProblem'
import { crocKey, isCrocProblem, makeCrocRound, parseCrocKey } from './crocProblem'
import { digitalKey, isDigitalProblem, makeDigitalRound, parseDigitalKey } from './digitalProblem'
import { isFrogProblem, makeFrogRound } from './frogProblem'
import { gridKey, isGridProblem, makeGridRound, parseGridKey } from './gridProblem'
import {
  buildLearningReport,
  clearLearning,
  defaultAdaptive,
  difficultyFor,
  emptyLearning,
  LEARNING_KEY,
  mistakeTagForClock,
  mistakeTagForCroc,
  mistakeTagForDigital,
  mistakeTagForGrid,
  mistakeTagForMath,
  mistakeTagForShop,
  mistakeTagForSquirrel,
  mistakeTagForTenbox,
  mistakeTagForTrain,
  readLearning,
  recordLearningRound,
  stepAdaptive,
  updateKeyPool,
  writeLearning,
} from './learningState'
import { makeNoZeroRound, makeRound, mulberry32, problemKey, ROUND_SIZE } from './makeProblem'
import { isShopProblem, makeShopRound, parseShopKey, shopKey } from './shopProblem'
import { isSquirrelProblem, makeSquirrelRound, parseSquirrelKey, squirrelSignature } from './squirrelProblem'
import { isTenboxProblem, makeTenboxRound, parseTenboxKey, tenboxSignature } from './tenboxProblem'
import { isTrainProblem, makeTrainRound, parseTrainKey, trainKey } from './trainProblem'

const DAY = 24 * 60 * 60 * 1000
const T0 = new Date(2026, 11, 26, 10, 0, 0).getTime()

describe('自适应难度状态机 stepAdaptive', () => {
  it('连续首次答对 8 题自动加难，每轮最多升 1 档，连胜跨轮延续', () => {
    const start = defaultAdaptive()
    expect(start.level).toBe(2)

    // 4 连对：暂未达 8 连，保留连胜
    const mid = stepAdaptive(start, [false, false, false, false])
    expect(mid.level).toBe(2)
    expect(mid.upStreak).toBe(4)

    // 再来 4 连对：达 8 连，升到 3 档
    const up = stepAdaptive(mid, [false, false, false, false])
    expect(up.level).toBe(3)
    expect(up.upStreak).toBe(0)

    // 从 1 档全对 10 题也只升 1 档到 2 档（不跳级到 3）
    const fromLow = stepAdaptive({ level: 1, upStreak: 0, downStreak: 0 }, Array(10).fill(false))
    expect(fromLow.level).toBe(2)
    expect(fromLow.upStreak).toBe(2)
  })

  it('连续出错 3 题自动退回一档，最低 1 档', () => {
    const start = defaultAdaptive()
    const down = stepAdaptive(start, [false, true, true, true, false])
    expect(down.level).toBe(1)
    expect(down.downStreak).toBe(0)

    const floor = stepAdaptive({ level: 1, upStreak: 0, downStreak: 0 }, [true, true, true, true])
    expect(floor.level).toBe(1)
  })
})

describe('通用错题池与近 7 天学习报告', () => {
  it('updateKeyPool：错题置顶、首次答对移除、去重且不超过上限', () => {
    const pool = updateKeyPool(
      ['a', 'b', 'bad'],
      ['a', 'c', 'd'],
      [false, true, true],
      (x) => x,
      (k) => k !== 'bad',
      3,
    )
    expect(pool).toEqual(['d', 'c', 'b'])
  })

  it('按近 7 天滚动裁剪旧记录，并准确汇总正确率、活跃天数、常错题型与玩法排序', () => {
    const storage = memoryStorage()
    let store = emptyLearning()
    // 10 天前的记录应被窗口裁剪掉
    store = recordLearningRound(store, {
      kind: 'practice',
      nowMs: T0 - 10 * DAY,
      questions: 10,
      firstTry: 5,
      wrongOnce: [true, true, true, true, true, false, false, false, false, false],
      mistakeTags: ['10以内减法'],
      adaptiveEnabled: true,
    })
    // 2 天前：凑十箱 1 轮，错 3 题（3 连错退回基础档）
    store = recordLearningRound(store, {
      kind: 'tenbox',
      nowMs: T0 - 2 * DAY,
      questions: 10,
      firstTry: 7,
      wrongOnce: [true, true, true, false, false, false, false, false, false, false],
      mistakeTags: ['破十退位减', '破十退位减', '凑十进位加'],
      nextMissed: ['14-7', '13-6'],
      adaptiveEnabled: true,
    })
    // 今天：小闹钟 2 轮，全对 10+10 升进阶档
    store = recordLearningRound(store, {
      kind: 'clock',
      nowMs: T0,
      questions: 10,
      firstTry: 10,
      wrongOnce: Array(10).fill(false),
      mistakeTags: [],
      nextMissed: [],
      adaptiveEnabled: true,
    })
    store = recordLearningRound(store, {
      kind: 'clock',
      nowMs: T0,
      questions: 10,
      firstTry: 9,
      wrongOnce: [false, false, true, false, false, false, false, false, false, false],
      mistakeTags: ['认半点'],
      nextMissed: ['7:30'],
      adaptiveEnabled: true,
    })

    writeLearning(storage, store)
    const reloaded = readLearning(storage, T0)
    expect(reloaded.days).toHaveLength(2)
    expect(difficultyFor(reloaded, 'tenbox', true)).toBe(1)
    expect(difficultyFor(reloaded, 'tenbox', false)).toBe(2)
    expect(difficultyFor(reloaded, 'clock', true)).toBe(3)

    const report = buildLearningReport(reloaded, T0, { practiceMissedCount: 1, adaptiveEnabled: true })
    expect(report.totalRounds).toBe(3)
    expect(report.totalQuestions).toBe(30)
    expect(report.totalFirstTry).toBe(26)
    expect(report.accuracy).toBe(87)
    expect(report.activeDays).toBe(2)
    expect(report.pendingMissedTotal).toBe(4) // 1 practice + 2 tenbox + 1 clock
    expect(report.topMistakes[0]).toEqual({ tag: '破十退位减', count: 2 })
    expect(report.plays.map((p) => p.kind)).toEqual(['clock', 'tenbox'])
    expect(report.plays[0]?.level).toBe(3)
    expect(report.plays[0]?.levelLabel).toBe('进阶')
    expect(report.plays[1]?.level).toBe(1)
    expect(report.plays[1]?.topMistake).toBe('破十退位减')

    // 坏 JSON 安全回落，clearLearning 清除存储
    storage.setItem(LEARNING_KEY, '{broken')
    expect(readLearning(storage, T0).days).toEqual([])
    clearLearning(storage)
    expect(storage.getItem(LEARNING_KEY)).toBeNull()
  })

  it('各玩法错题题型归类输出可读中文标签', () => {
    expect(mistakeTagForMath({ a: 8, b: 5, op: '+', answer: 13 })).toBe('进位加法')
    expect(mistakeTagForMath({ a: 14, b: 6, op: '-', answer: 8 })).toBe('退位减法')
    expect(mistakeTagForMath({ a: 5, b: 0, op: '+', answer: 5 })).toBe('含 0 运算')
    expect(mistakeTagForTrain({ target: 10, cars: [] })).toBe('凑 10 分合')
    expect(
      mistakeTagForCroc({
        left: { kind: 'expr', a: 3, op: '+', b: 4, value: 7 },
        right: { kind: 'expr', a: 9, op: '-', b: 2, value: 7 },
        answer: '=',
      }),
    ).toBe('双算式比大小')
    expect(
      mistakeTagForSquirrel({ start: 5, op1: '+', step1: 3, mid: 8, op2: '-', step2: 2, answer: 6 }),
    ).toBe('加减混合两步')
    expect(mistakeTagForTenbox({ a: 15, op: '-', b: 7, answer: 8 })).toBe('破十退位减')
    expect(mistakeTagForClock({ target: { hour: 4, minute: 30 }, choices: [] })).toBe('认半点')
    expect(mistakeTagForDigital({ target: { hour: 9, minute: 5 }, choices: [] })).toBe('前导零分钟')
    expect(
      mistakeTagForShop({ kind: 'change', item: 'apple', price: 13, paid: 20, target: 7 }),
    ).toBe('20元找零')
    expect(mistakeTagForGrid({ kind: 'cross', center: 34, missing: 'top', answer: 24 })).toBe(
      '百数表上下±10',
    )
    expect(
      mistakeTagForGrid({ kind: 'seq', values: [20, 18, 16, 14, 12], step: -2, missingIndex: 4, answer: 12 }),
    ).toBe('倒数找规律')
  })
})

describe('全 12 种玩法：错题重出与自适应难度验证', () => {
  it('practice / seesaw / bowl：支持错题重出与 3 档难度', () => {
    const easy = makeRound('mix', ROUND_SIZE, mulberry32(1), 10, true, [], 1)
    const hard = makeRound('mix', ROUND_SIZE, mulberry32(1), 10, true, [], 3)
    expect(easy.every((p) => Math.max(p.a, p.b, p.answer) <= 7)).toBe(true)
    expect(hard.every((p) => Math.max(p.a, p.b, p.answer) >= 7)).toBe(true)

    const noZero = makeNoZeroRound('mix', ROUND_SIZE, mulberry32(2), 10, ['8-3', '4+5'], 3)
    const keys = noZero.map(problemKey)
    expect(keys).toContain('8-3')
    expect(keys).toContain('4+5')
  })

  it('frog：错题重出同时严格保持荷叶连续链', () => {
    const round = makeFrogRound('mix', mulberry32(3), ROUND_SIZE, ['3+5', '8-4'], 3)
    expect(round).toHaveLength(ROUND_SIZE)
    expect(round.every(isFrogProblem)).toBe(true)
    expect(round.every((p, idx) => idx === 0 || p.a === round[idx - 1]!.answer)).toBe(true)
    expect(round.map(problemKey)).toContain('3+5')
  })

  it('train：错题重出含原分合对，进阶档凑 10 比例更高', () => {
    expect(parseTrainKey('10:3+7')).toEqual({ target: 10, pair: [3, 7] })
    const round = makeTrainRound(mulberry32(4), ROUND_SIZE, ['10:3+7', '8:3+5'], 2)
    expect(round.every(isTrainProblem)).toBe(true)
    expect(
      round.some(
        (p) => p.target === 10 && p.cars.some((c) => c.value === 3) && p.cars.some((c) => c.value === 7),
      ),
    ).toBe(true)
    expect(trainKey(round[0]!)).toMatch(/^\d{1,2}:\d\+\d$/)

    const easy = makeTrainRound(mulberry32(5), ROUND_SIZE, [], 1)
    const hard = makeTrainRound(mulberry32(5), ROUND_SIZE, [], 3)
    expect(hard.filter((p) => p.target === 10).length).toBeGreaterThan(
      easy.filter((p) => p.target === 10).length,
    )
  })

  it('croc：错题重出遵循加减模式，进阶档双算式更多', () => {
    const key = '3+4_n6'
    expect(parseCrocKey(key)?.answer).toBe('>')
    const round = makeCrocRound('add', mulberry32(6), ROUND_SIZE, [key, '9-2_n5'], 2)
    expect(round.every(isCrocProblem)).toBe(true)
    expect(round.map(crocKey)).toContain(key)
    expect(round.map(crocKey)).not.toContain('9-2_n5')

    const easy = makeCrocRound('mix', mulberry32(7), ROUND_SIZE, [], 1)
    const hard = makeCrocRound('mix', mulberry32(7), ROUND_SIZE, [], 3)
    expect(easy.every((p) => !(p.left.kind === 'expr' && p.right.kind === 'expr'))).toBe(true)
    expect(hard.some((p) => p.left.kind === 'expr' && p.right.kind === 'expr')).toBe(true)
  })

  it('squirrel：错题重出且基础档步长更温和', () => {
    expect(parseSquirrelKey('4+3-2')?.answer).toBe(5)
    const round = makeSquirrelRound('mix', mulberry32(8), ROUND_SIZE, ['4+3-2'], 2)
    expect(round.every(isSquirrelProblem)).toBe(true)
    expect(round.map(squirrelSignature)).toContain('4+3-2')

    const easy = makeSquirrelRound('add', mulberry32(9), ROUND_SIZE, [], 1)
    expect(easy.every((p) => p.step1 <= 3 && p.step2 <= 3)).toBe(true)
  })

  it('tenbox：错题重出，基础档偏 8+/9+，进阶档偏 6/7/8 大数进退位', () => {
    expect(parseTenboxKey('7+6')?.answer).toBe(13)
    const round = makeTenboxRound('mix', mulberry32(10), ROUND_SIZE, ['7+6', '15-8'], 2)
    expect(round.every(isTenboxProblem)).toBe(true)
    expect(round.map(tenboxSignature)).toContain('7+6')
    expect(round.map(tenboxSignature)).toContain('15-8')

    const easyAdd = makeTenboxRound('add', mulberry32(11), ROUND_SIZE, [], 1)
    expect(easyAdd.every((p) => p.a >= 8)).toBe(true)
  })

  it('clock / digital / shop / grid：错题重出且全部合法', () => {
    expect(parseClockKey('7:30')).toEqual({ hour: 7, minute: 30 })
    const clock = makeClockRound(mulberry32(12), ROUND_SIZE, 'mix', ['7:30', '3:00'], 3)
    expect(clock.every(isClockProblem)).toBe(true)
    expect(clock.map((p) => clockKey(p.target))).toContain('7:30')
    expect(clock.filter((p) => p.target.minute === 30).length).toBeGreaterThanOrEqual(6)

    expect(parseDigitalKey('09:05')).toEqual({ hour: 9, minute: 5 })
    const digital = makeDigitalRound(mulberry32(13), ROUND_SIZE, ['09:05'], 3)
    expect(digital.every(isDigitalProblem)).toBe(true)
    expect(digital.map((p) => digitalKey(p.target))).toContain('09:05')

    expect(parseShopKey('change:20:13')).toEqual({ kind: 'change', paid: 20, price: 13 })
    const shop = makeShopRound(mulberry32(14), ROUND_SIZE, 'mix', ['change:20:13', 'pay:16'], 1)
    expect(shop.every(isShopProblem)).toBe(true)
    expect(shop.map(shopKey)).toContain('change:20:13')
    expect(shop.map(shopKey)).toContain('pay:16')

    expect(parseGridKey('cross:34:top')?.answer).toBe(24)
    expect(parseGridKey('seq:-2:20:4')?.answer).toBe(12)
    const grid = makeGridRound(mulberry32(15), ROUND_SIZE, ['cross:34:top', 'seq:-2:20:4'], 3)
    expect(grid.every(isGridProblem)).toBe(true)
    expect(grid.map(gridKey)).toContain('cross:34:top')
    expect(grid.map(gridKey)).toContain('seq:-2:20:4')
  })
})
