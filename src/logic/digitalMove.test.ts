import { describe, expect, it } from 'vitest'
import {
  arriveDigitalNext,
  chooseDigitalTime,
  createDigitalPlay,
  digitalForDisk,
  hasDigitalProgress,
  restoreDigital,
  toggleDigitalHint,
} from './digitalMove'
import {
  digitalKey,
  formatDigitalChinese,
  formatDigitalHour,
  formatDigitalMinute,
  formatDigitalSub,
  isDigitalProblem,
  makeDigitalRound,
} from './digitalProblem'
import { mulberry32 } from './makeProblem'

describe('⏱️ 电子表出题与状态流转', () => {
  it('每局 10 题覆盖整点、半点、前导零分钟与一刻/整十分，每题 4 选 1 互不重复', () => {
    for (let seed = 1; seed <= 25; seed += 1) {
      const round = makeDigitalRound(mulberry32(seed))
      expect(round).toHaveLength(10)
      const targetKeys = new Set<string>()
      let whole = 0
      let half = 0
      let leadingZero = 0
      let other = 0
      for (const p of round) {
        expect(isDigitalProblem(p)).toBe(true)
        targetKeys.add(digitalKey(p.target))
        if (p.target.minute === 0) whole += 1
        else if (p.target.minute === 30) half += 1
        else if (p.target.minute < 10) leadingZero += 1
        else other += 1
      }
      expect(targetKeys.size).toBe(10)
      expect(whole).toBe(3)
      expect(half).toBe(3)
      expect(leadingZero).toBe(2)
      expect(other).toBe(2)
    }
  })

  it('格式化函数正确处理前导零、整点、半点与普通分钟', () => {
    expect(formatDigitalHour({ hour: 7, minute: 0 })).toBe('07')
    expect(formatDigitalMinute({ hour: 7, minute: 5 })).toBe('05')
    expect(formatDigitalChinese({ hour: 7, minute: 0 })).toBe('7点整')
    expect(formatDigitalSub({ hour: 7, minute: 0 })).toBe('整点')
    expect(formatDigitalChinese({ hour: 8, minute: 30 })).toBe('8点半')
    expect(formatDigitalSub({ hour: 8, minute: 30 })).toBe('8点30分')
    expect(formatDigitalChinese({ hour: 9, minute: 5 })).toBe('9点零5分')
    expect(formatDigitalSub({ hour: 9, minute: 5 })).toBe('')
    expect(formatDigitalChinese({ hour: 11, minute: 45 })).toBe('11点45分')
  })

  it('答错轻晃还原不推进，答对蜂鸣推进，提示同题只计一次，落盘归一化动画态', () => {
    const round = makeDigitalRound(mulberry32(7))
    const play = createDigitalPlay(round)
    expect(hasDigitalProgress(play)).toBe(false)

    expect(toggleDigitalHint(play)).toBe(true)
    expect(play.showHint).toBe(true)
    expect(play.hintThisRound).toBe(1)
    expect(toggleDigitalHint(play)).toBe(true)
    expect(toggleDigitalHint(play)).toBe(true)
    expect(play.hintThisRound).toBe(1)
    expect(hasDigitalProgress(play)).toBe(true)

    const targetKey = digitalKey(round[0]!.target)
    const wrongChoice = round[0]!.choices.find((c) => digitalKey(c) !== targetKey)!
    expect(chooseDigitalTime(play, digitalKey(wrongChoice))).toBe('wrong')
    expect(play.motion).toBe('shake')
    expect(play.wrongOnce[0]).toBe(true)
    const diskWhileWrong = digitalForDisk(play)
    expect(diskWhileWrong.index).toBe(0)
    expect(diskWhileWrong.motion).toBe('idle')

    restoreDigital(play)
    expect(play.motion).toBe('idle')
    expect(chooseDigitalTime(play, targetKey)).toBe('correct')
    expect(play.motion).toBe('beep')
    expect(play.firstTryThisRound).toBe(0)

    const diskWhileRight = digitalForDisk(play)
    expect(diskWhileRight.index).toBe(1)
    expect(diskWhileRight.motion).toBe('idle')

    expect(arriveDigitalNext(play)).toBe('next')
    expect(play.index).toBe(1)
    expect(play.showHint).toBe(false)
  })
})
