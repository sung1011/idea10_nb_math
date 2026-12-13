import { describe, expect, it } from 'vitest'
import { mulberry32 } from './makeProblem'
import {
  arriveSquirrelNext,
  confirmSquirrel,
  createSquirrelPlay,
  restoreSquirrel,
  squirrelDoorOpen,
  squirrelForDisk,
  tapSquirrelDelete,
  tapSquirrelDigit,
  toggleSquirrelHint,
} from './squirrelMove'
import { isSquirrelProblem, makeSquirrelRound, squirrelSignature } from './squirrelProblem'

describe('小松鼠树洞（连加 / 连减 / 加减混合）出题与状态机', () => {
  it('连加、连减、混合三种模式均生成 10 道不重复合法题，中间数 mid 与得数全程在 1..10', () => {
    for (let seed = 1; seed <= 30; seed += 1) {
      const addRound = makeSquirrelRound('add', mulberry32(seed))
      expect(addRound).toHaveLength(10)
      expect(new Set(addRound.map(squirrelSignature)).size).toBe(10)
      for (const p of addRound) {
        expect(isSquirrelProblem(p)).toBe(true)
        expect(p.op1).toBe('+')
        expect(p.op2).toBe('+')
      }

      const subRound = makeSquirrelRound('sub', mulberry32(seed + 100))
      expect(subRound).toHaveLength(10)
      expect(new Set(subRound.map(squirrelSignature)).size).toBe(10)
      for (const p of subRound) {
        expect(isSquirrelProblem(p)).toBe(true)
        expect(p.op1).toBe('-')
        expect(p.op2).toBe('-')
      }

      const mixRound = makeSquirrelRound('mix', mulberry32(seed + 200))
      expect(mixRound).toHaveLength(10)
      expect(new Set(mixRound.map(squirrelSignature)).size).toBe(10)
      expect(mixRound.some((p) => p.op1 === '+' && p.op2 === '-')).toBe(true)
      expect(mixRound.some((p) => p.op1 === '-' && p.op2 === '+')).toBe(true)
      for (const p of mixRound) {
        expect(isSquirrelProblem(p)).toBe(true)
        if (p.op1 !== p.op2) expect(p.step1).not.toBe(p.step2)
      }
    }
  })

  it('单数字直替改数（1 后接 0 兼容 10）、第一步提示计次、错答不揭树洞门、答对开门前进', () => {
    const round = makeSquirrelRound('mix', mulberry32(9))
    round[0] = {
      start: 6,
      op1: '-',
      step1: 2,
      mid: 4,
      op2: '+',
      step2: 5,
      answer: 9,
    }
    const play = createSquirrelPlay(round)
    expect(confirmSquirrel(play)).toBe('empty')
    expect(squirrelDoorOpen(play)).toBe(false)

    // 单数字覆盖替换 + 10 兼容
    tapSquirrelDigit(play, '5')
    expect(play.input).toBe('5')
    tapSquirrelDigit(play, '3')
    expect(play.input).toBe('3')
    tapSquirrelDigit(play, '1')
    tapSquirrelDigit(play, '0')
    expect(play.input).toBe('10')
    tapSquirrelDelete(play)
    expect(play.input).toBe('1')

    // 第一步脚印提示只记 1 次
    expect(toggleSquirrelHint(play)).toBe(true)
    expect(play.showHint).toBe(true)
    expect(toggleSquirrelHint(play)).toBe(true)
    expect(play.hintThisRound).toBe(1)

    // 错答（比如如果从右往左错算 6-(2+5) 或乱猜 3）不揭门
    tapSquirrelDigit(play, '3')
    expect(confirmSquirrel(play)).toBe('wrong')
    expect(play.motion).toBe('shake')
    expect(squirrelDoorOpen(play)).toBe(false)
    expect(squirrelForDisk(play).input).toBe('')
    restoreSquirrel(play)
    expect(play.input).toBe('')

    // 答对 9 开树洞门庆祝
    tapSquirrelDigit(play, '9')
    expect(confirmSquirrel(play)).toBe('correct')
    expect(play.motion).toBe('cheer')
    expect(squirrelDoorOpen(play)).toBe(true)
    expect(squirrelForDisk(play).index).toBe(1)
    expect(arriveSquirrelNext(play)).toBe('next')
    expect(play.index).toBe(1)
    expect(squirrelDoorOpen(play)).toBe(false)
  })
})
