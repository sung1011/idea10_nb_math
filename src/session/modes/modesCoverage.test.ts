import { describe, expect, it } from 'vitest'
import { clockKey, isClockProblem, makeClockRound, parseClockKey } from '../../logic/clockProblem'
import { isCrocProblem, makeCrocRound, parseCrocKey } from '../../logic/crocProblem'
import { digitalKey, isDigitalProblem, makeDigitalRound, parseDigitalKey } from '../../logic/digitalProblem'
import { isGridProblem, makeGridRound, parseGridKey } from '../../logic/gridProblem'
import { parseLearning } from '../../logic/learningState'
import { mulberry32, ROUND_SIZE } from '../../logic/makeProblem'
import { isShopProblem, makeShopRound, parseShopKey } from '../../logic/shopProblem'
import { isSquirrelProblem, makeSquirrelRound, parseSquirrelKey } from '../../logic/squirrelProblem'
import { isTenboxProblem, makeTenboxRound, parseTenboxKey } from '../../logic/tenboxProblem'
import { isTrainProblem, makeTrainRound, parseTrainKey } from '../../logic/trainProblem'
import { memoryStorage } from '../../storage/appStorage'
import { gameViewFrom, parsePlay } from '../../storage/playSnapshot'
import { createAppSession } from '../appSession'

function makeTimedSession(seed = 41) {
  const timers: Array<() => void> = []
  const session = createAppSession({
    storage: memoryStorage(),
    rng: mulberry32(seed),
    reducedMotion: () => false,
    delay: (fn) => {
      timers.push(fn)
      return timers.length
    },
    cancelDelay: () => undefined,
  })
  const flushTimers = () => {
    let guard = 0
    while (timers.length > 0 && guard < 30) {
      guard += 1
      timers.shift()!()
    }
  }
  return { session, flushTimers }
}

describe('全玩法控制器分支覆盖（classicModes & advancedModes）', () => {
  it('classicModes：seesaw / bowl / frog / train / croc 错答、提示、清空、重开与 flush 分支', () => {
    const { session, flushTimers } = makeTimedSession(41)

    // seesaw: delete, wrong confirm, flush mid-move, help, another
    session.switchPlay('seesaw')
    session.seesawTapConfirm() // empty
    session.seesawTapDigit('9')
    session.seesawTapDelete()
    session.seesawTapDigit('9')
    session.seesawTapConfirm()
    session.flushSeesawMove()
    session.seesawHelp()
    session.anotherSeesaw()

    // bowl: intro timer, wrong confirm, delete, help, flush
    session.switchPlay('bowl')
    flushTimers()
    session.bowlTapConfirm() // empty
    session.bowlTapDigit('9')
    session.bowlTapDelete()
    session.bowlTapDigit('9')
    session.bowlTapConfirm()
    session.flushBowlMove()
    session.bowlHelp()
    session.anotherBowl()

    // frog: empty jump, wrong pick + splash/return timers, correct jump + flush, another
    session.switchPlay('frog')
    session.frogJump() // empty
    const fp = session.state.frog!.problems[0]!
    const wrongPad = fp.answer === 1 ? 2 : fp.answer - 1
    session.frogPick(wrongPad)
    session.frogJump()
    flushTimers()
    session.frogPick(fp.answer)
    session.frogJump()
    session.flushFrogMove()
    session.anotherFrog()

    // train: empty confirm, undo, help, short/over wrong confirm + flush, another
    session.switchPlay('train')
    session.trainConfirm() // empty
    const tp = session.state.train!.problems[0]!
    session.trainTapCar(tp.cars[0]!.id)
    session.trainUndo()
    session.trainHelp()
    session.trainTapCar(tp.cars[0]!.id)
    session.trainConfirm() // single car / short
    session.flushTrainMove()
    session.anotherTrain()

    // croc: hint, wrong choice + flush, mode change reset, another
    session.switchPlay('croc')
    session.crocToggleHint()
    const cp = session.state.croc!.problems[0]!
    session.crocChoose(cp.answer === '>' ? '<' : '>')
    session.flushCrocMove()
    session.anotherCroc()
    session.openSettings()
    session.setMode('add')
    session.closeSettings()
    expect(session.state.view).toBe('croc')
  })

  it('advancedModes：squirrel / tenbox / clock / digital / shop / grid 错答、筛选、朗读与 flush 分支', () => {
    const { session, flushTimers } = makeTimedSession(52)

    // squirrel: digit/delete/empty/wrong/hint/speak/mode/flush/another
    session.switchPlay('squirrel')
    session.squirrelTapConfirm()
    session.squirrelTapDigit('1')
    session.squirrelTapDelete()
    const sp = session.state.squirrel!.problems[0]!
    session.squirrelTapDigit(String(sp.answer === 9 ? 8 : 9))
    session.squirrelTapConfirm()
    session.flushSquirrelMove()
    session.squirrelToggleHint()
    session.squirrelSpeak()
    session.applySquirrelMode('add')
    session.applySquirrelMode('sub')
    session.anotherSquirrel()

    // tenbox: digit/delete/empty/wrong/hint/mode/flush/another
    session.switchPlay('tenbox')
    session.tenboxTapConfirm()
    session.tenboxTapDigit('1')
    session.tenboxTapDelete()
    session.tenboxTapDigit('1')
    session.tenboxTapConfirm()
    session.flushTenboxMove()
    session.tenboxToggleHint()
    session.applyTenboxMode('sub')
    session.applyTenboxMode('add')
    session.anotherTenbox()

    // clock: hint/speak/wrong/filter/flush/another
    session.switchPlay('clock')
    session.clockToggleHint()
    session.clockSpeak()
    const c0 = session.state.clock!.problems[0]!
    const wrongC = c0.choices.find((c) => clockKey(c) !== clockKey(c0.target))!
    session.clockChoose(clockKey(wrongC))
    session.flushClockMove()
    session.applyClockFilter('whole')
    session.applyClockFilter('half')
    session.applyClockFilter('mix')
    session.anotherClock()

    // digital: hint/wrong/correct/flush/another
    session.switchPlay('digital')
    session.digitalToggleHint()
    const d0 = session.state.digital!.problems[0]!
    const wrongD = d0.choices.find((c) => digitalKey(c) !== digitalKey(d0.target))!
    session.digitalChoose(digitalKey(wrongD))
    session.flushDigitalMove()
    session.digitalChoose(digitalKey(d0.target))
    flushTimers()
    session.anotherDigital()

    // shop: coins/remove/undo/clear/short/over/hint/speak/filter/flush/another
    session.switchPlay('shop')
    session.shopConfirm() // empty
    session.shopAddCoin(1)
    session.shopAddCoin(5)
    session.shopRemoveCoinAt(0)
    session.shopUndoCoin()
    session.shopAddCoin(10)
    session.shopClearTray()
    session.shopAddCoin(1)
    session.shopConfirm() // short
    session.flushShopMove()
    session.shopAddCoin(10)
    session.shopAddCoin(10)
    session.shopAddCoin(10)
    session.shopConfirm() // over
    session.flushShopMove()
    session.shopToggleHint()
    session.shopSpeak()
    session.applyShopFilter('pay')
    session.applyShopFilter('change')
    session.applyShopFilter('mix')
    session.anotherShop()

    // grid: digit/delete/empty/wrong/hint/speak/flush/another
    session.switchPlay('grid')
    session.gridTapConfirm()
    session.gridTapDigit('1')
    session.gridTapDelete()
    const gp = session.state.grid!.problems[0]!
    const wrongG = gp.answer === 99 ? '98' : '99'
    for (const ch of wrongG) session.gridTapDigit(ch)
    session.gridTapConfirm()
    session.flushGridMove()
    session.gridToggleHint()
    session.gridSpeak()
    session.anotherGrid()

    // settings mode change resets squirrel/tenbox
    session.openSettings()
    session.setMode('mix')
    session.closeSettings()
    expect(session.state.view).toBe('grid')
  })
})

describe('快照校验、题型校验与学习记录异常分支', () => {
  it('各玩法 is*Problem 与 parse*Key 拒绝非法输入并处理全部难度档', () => {
    expect(isClockProblem(null)).toBe(false)
    expect(isClockProblem({ target: { hour: 13, minute: 0 }, choices: [] })).toBe(false)
    expect(parseClockKey('99:00')).toBeNull()
    expect(makeClockRound(mulberry32(1), ROUND_SIZE, 'whole', ['3:30'], 1)).toHaveLength(10)
    expect(makeClockRound(mulberry32(1), ROUND_SIZE, 'half', ['3:00'], 3)).toHaveLength(10)

    expect(isDigitalProblem(null)).toBe(false)
    expect(isDigitalProblem({ target: { hour: 1, minute: 60 }, choices: [] })).toBe(false)
    expect(parseDigitalKey('13:00')).toBeNull()
    expect(makeDigitalRound(mulberry32(2), ROUND_SIZE, ['bad'], 1)).toHaveLength(10)

    expect(isShopProblem(null)).toBe(false)
    expect(isShopProblem({ kind: 'pay', item: 'apple', price: 1, paid: 0, target: 1 })).toBe(false)
    expect(isShopProblem({ kind: 'change', item: 'bad', price: 3, paid: 10, target: 7 })).toBe(false)
    expect(parseShopKey('pay:99')).toBeNull()
    expect(parseShopKey('change:10:10')).toBeNull()
    expect(makeShopRound(mulberry32(3), ROUND_SIZE, 'pay', ['change:10:3'], 3)).toHaveLength(10)
    expect(makeShopRound(mulberry32(3), ROUND_SIZE, 'change', ['pay:7'], 1)).toHaveLength(10)

    expect(isGridProblem(null)).toBe(false)
    expect(isGridProblem({ kind: 'cross', center: 10, missing: 'top', answer: 0 })).toBe(false)
    expect(isGridProblem({ kind: 'seq', values: [1, 2], step: 1, missingIndex: 1, answer: 2 })).toBe(false)
    expect(parseGridKey('cross:10:top')).toBeNull()
    expect(parseGridKey('seq:0:10:3')).toBeNull()
    expect(makeGridRound(mulberry32(4), ROUND_SIZE, ['bad'], 1)).toHaveLength(10)

    expect(isSquirrelProblem(null)).toBe(false)
    expect(isSquirrelProblem({ start: 0, op1: '+', step1: 1, mid: 1, op2: '+', step2: 1, answer: 2 })).toBe(
      false,
    )
    expect(parseSquirrelKey('bad')).toBeNull()
    expect(makeSquirrelRound('sub', mulberry32(5), ROUND_SIZE, ['bad'], 3)).toHaveLength(10)
    expect(makeSquirrelRound('mix', mulberry32(5), ROUND_SIZE, ['bad'], 1)).toHaveLength(10)

    expect(isTenboxProblem(null)).toBe(false)
    expect(isTenboxProblem({ a: 5, op: '+', b: 2, answer: 7 })).toBe(false)
    expect(isTenboxProblem({ a: 15, op: '-', b: 2, answer: 13 })).toBe(false)
    expect(parseTenboxKey('bad')).toBeNull()
    expect(makeTenboxRound('sub', mulberry32(6), ROUND_SIZE, ['8+5'], 1)).toHaveLength(10)
    expect(makeTenboxRound('add', mulberry32(6), ROUND_SIZE, ['14-7'], 3)).toHaveLength(10)

    expect(isTrainProblem(null)).toBe(false)
    expect(isTrainProblem({ target: 11, cars: [] })).toBe(false)
    expect(parseTrainKey('11')).toBeNull()
    expect(parseTrainKey('10:4+4')).toBeNull()
    expect(parseTrainKey('10')).toEqual({ target: 10, pair: null })
    expect(makeTrainRound(mulberry32(7), ROUND_SIZE, ['bad'], 3)).toHaveLength(10)

    expect(isCrocProblem(null)).toBe(false)
    expect(
      isCrocProblem({ left: { kind: 'num', value: 5 }, right: { kind: 'num', value: 5 }, answer: '=' }),
    ).toBe(false)
    expect(parseCrocKey('bad')).toBeNull()
    expect(makeCrocRound('sub', mulberry32(8), ROUND_SIZE, ['bad'], 1)).toHaveLength(10)
  })

  it('parsePlay 与 parseLearning 正确处理损坏片段、非法视图与旧版 bus 回退', () => {
    expect(parsePlay(null, 'mix')).toBeNull()
    expect(parsePlay({ view: 'unknown' }, 'mix')).toBeNull()
    expect(gameViewFrom('settings', 'unknown', true)).toBe('complete')
    expect(gameViewFrom('settings', 'unknown', false)).toBe('practice')

    // parseLearning 过滤非法版本、非法玩法键、超限字段
    const now = Date.now()
    expect(parseLearning(null, now).days).toEqual([])
    expect(parseLearning({ version: 2 }, now).days).toEqual([])
    const cleaned = parseLearning(
      {
        version: 1,
        missed: { unknown: ['1'], clock: ['3:00', '3:00', '', 123] },
        adaptive: {
          unknown: { level: 2 },
          clock: { level: 9 },
          tenbox: { level: 3, upStreak: 2, downStreak: 0 },
        },
        days: [null, { date: '1999-01-01', byPlay: { clock: { rounds: 1, questions: 10, firstTry: 8 } } }],
      },
      now,
    )
    expect(cleaned.missed.clock).toEqual(['3:00'])
    expect(cleaned.adaptive.tenbox?.level).toBe(3)
    expect(cleaned.adaptive.clock).toBeUndefined()
    expect(cleaned.days).toEqual([])
  })
})
