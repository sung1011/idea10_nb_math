import { describe, expect, it } from 'vitest'
import {
  arriveClockNext,
  chooseClockTime,
  clockForDisk,
  createClockPlay,
  toggleClockHint,
} from './clockMove'
import { clockKey, isClockProblem, makeClockRound } from './clockProblem'
import {
  arriveGridNext,
  confirmGrid,
  createGridPlay,
  gridForDisk,
  tapGridDigit,
  toggleGridHint,
} from './gridMove'
import { isGridProblem, makeGridRound } from './gridProblem'
import { mulberry32 } from './makeProblem'
import {
  addShopCoin,
  arriveShopNext,
  confirmShop,
  createShopPlay,
  removeShopCoinAt,
  restoreShop,
  shopForDisk,
  trayTotal,
} from './shopMove'
import { isShopProblem, makeShopRound } from './shopProblem'
import {
  arriveTenboxNext,
  confirmTenbox,
  createTenboxPlay,
  tapTenboxDigit,
  tenboxForDisk,
  toggleTenboxHint,
} from './tenboxMove'
import { isTenboxProblem, makeTenboxRound } from './tenboxProblem'

describe('四大进阶新玩法核心逻辑（凑十箱 / 小闹钟 / 小卖部 / 百数表）', () => {
  it('📦 凑十箱：进位加法与退位减法合法、20 以内双位输入顺畅、磁盘快照归一化动画态', () => {
    const mix = makeTenboxRound('mix', mulberry32(101))
    expect(mix).toHaveLength(10)
    expect(mix.every(isTenboxProblem)).toBe(true)
    expect(mix.filter((p) => p.op === '+')).toHaveLength(5)
    expect(mix.filter((p) => p.op === '-')).toHaveLength(5)

    const play = createTenboxPlay(mix)
    tapTenboxDigit(play, '1')
    tapTenboxDigit(play, '3')
    expect(play.input).toBe('13')
    tapTenboxDigit(play, '8')
    expect(play.input).toBe('8')
    toggleTenboxHint(play)
    expect(play.hintThisRound).toBe(1)

    const ans = String(play.problems[0]!.answer)
    play.input = ''
    for (const ch of ans) tapTenboxDigit(play, ch)
    expect(confirmTenbox(play)).toBe('correct')
    const disk = tenboxForDisk(play)
    expect(disk.index).toBe(1)
    expect(disk.motion).toBe('idle')
    expect(arriveTenboxNext(play)).toBe('next')
  })

  it('🕰️ 小闹钟：整点与半点各 5 题且 4 个选项互不重复含正解', () => {
    const round = makeClockRound(mulberry32(202))
    expect(round).toHaveLength(10)
    expect(round.every(isClockProblem)).toBe(true)
    expect(round.filter((p) => p.target.minute === 0)).toHaveLength(5)
    expect(round.filter((p) => p.target.minute === 30)).toHaveLength(5)

    const play = createClockPlay(round)
    toggleClockHint(play)
    expect(play.hintThisRound).toBe(1)
    const wrong = round[0]!.choices.find((c) => clockKey(c) !== clockKey(round[0]!.target))!
    expect(chooseClockTime(play, clockKey(wrong))).toBe('wrong')
    expect(clockForDisk(play).index).toBe(0)
    play.moving = false
    play.locked = false
    expect(chooseClockTime(play, clockKey(round[0]!.target))).toBe('correct')
    expect(clockForDisk(play).index).toBe(1)
    expect(arriveClockNext(play)).toBe('next')
  })

  it('🛒 小卖部：付钱与找零各 5 题，支持硬币加减与少了/多了分级反馈', () => {
    const round = makeShopRound(mulberry32(303))
    expect(round).toHaveLength(10)
    expect(round.every(isShopProblem)).toBe(true)
    expect(round.filter((p) => p.kind === 'pay')).toHaveLength(5)
    expect(round.filter((p) => p.kind === 'change')).toHaveLength(5)

    round[0] = { kind: 'pay', item: 'apple', price: 7, paid: 0, target: 7 }
    const play = createShopPlay(round)
    addShopCoin(play, 5)
    expect(trayTotal(play)).toBe(5)
    expect(confirmShop(play)).toBe('short')
    restoreShop(play)
    // 保留原有 5 元，直接再放一枚 5 元超额
    addShopCoin(play, 5)
    expect(confirmShop(play)).toBe('over')
    restoreShop(play)
    // 取走第二枚 5 元，换成 2 枚 1 元正好 7 元
    removeShopCoinAt(play, 1)
    addShopCoin(play, 1)
    addShopCoin(play, 1)
    expect(confirmShop(play)).toBe('correct')
    expect(shopForDisk(play).index).toBe(1)
    expect(arriveShopNext(play)).toBe('next')
  })

  it('🧩 百数表：6 道十字格 + 4 道找规律，答案均在 1..99 且支持双位输入', () => {
    const round = makeGridRound(mulberry32(404))
    expect(round).toHaveLength(10)
    expect(round.every(isGridProblem)).toBe(true)
    expect(round.filter((p) => p.kind === 'cross')).toHaveLength(6)
    expect(round.filter((p) => p.kind === 'seq')).toHaveLength(4)

    const play = createGridPlay(round)
    toggleGridHint(play)
    expect(play.hintThisRound).toBe(1)
    for (const ch of String(round[0]!.answer)) tapGridDigit(play, ch)
    expect(confirmGrid(play)).toBe('correct')
    expect(gridForDisk(play).index).toBe(1)
    expect(arriveGridNext(play)).toBe('next')
  })
})
