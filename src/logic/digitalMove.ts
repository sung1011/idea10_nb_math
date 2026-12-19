import { ROUND_SIZE } from './makeProblem'
import { digitalKey, isDigitalProblem, type DigitalProblem } from './digitalProblem'

export type DigitalMotion = 'idle' | 'beep' | 'shake'

export const DIGITAL_BEEP_MS = 1000
export const DIGITAL_SHAKE_MS = 820

export type DigitalPlay = {
  problems: DigitalProblem[]
  index: number
  pickedKey: string
  showHint: boolean
  motion: DigitalMotion
  outcome: '' | 'correct' | 'wrong'
  moving: boolean
  settled: boolean
  accounted: boolean
  locked: boolean
  wrongOnce: boolean[]
  hintOnce: boolean[]
  firstTryThisRound: number
  hintThisRound: number
}

export type DigitalChooseResult = 'locked' | 'invalid' | 'correct' | 'wrong'

export function currentDigitalProblem(play: DigitalPlay): DigitalProblem {
  const p = play.problems[play.index]
  if (!p) throw new Error('没有当前电子表题目')
  return p
}

export function createDigitalPlay(problems: DigitalProblem[]): DigitalPlay {
  if (problems.length !== ROUND_SIZE) throw new Error('电子表必须 10 题')
  if (!problems.every(isDigitalProblem)) throw new Error('电子表题目不合法')
  return {
    problems: problems.map((p) => ({
      target: { ...p.target },
      choices: p.choices.map((c) => ({ ...c })),
    })),
    index: 0,
    pickedKey: '',
    showHint: false,
    motion: 'idle',
    outcome: '',
    moving: false,
    settled: false,
    accounted: false,
    locked: false,
    wrongOnce: Array.from({ length: ROUND_SIZE }, () => false),
    hintOnce: Array.from({ length: ROUND_SIZE }, () => false),
    firstTryThisRound: 0,
    hintThisRound: 0,
  }
}

export function toggleDigitalHint(play: DigitalPlay): boolean {
  if (play.settled || play.moving || play.locked) return false
  play.showHint = !play.showHint
  if (play.showHint && !play.hintOnce[play.index]) {
    play.hintOnce[play.index] = true
    play.hintThisRound += 1
  }
  return true
}

export function chooseDigitalTime(play: DigitalPlay, key: string): DigitalChooseResult {
  if (play.moving || play.settled || play.locked) return 'locked'
  const problem = currentDigitalProblem(play)
  if (!problem.choices.some((c) => digitalKey(c) === key)) return 'invalid'
  play.pickedKey = key
  play.locked = true
  play.moving = true
  if (key === digitalKey(problem.target)) {
    if (!play.wrongOnce[play.index]) play.firstTryThisRound += 1
    play.outcome = 'correct'
    play.motion = 'beep'
    return 'correct'
  }
  play.wrongOnce[play.index] = true
  play.outcome = 'wrong'
  play.motion = 'shake'
  return 'wrong'
}

export function restoreDigital(play: DigitalPlay): void {
  play.pickedKey = ''
  play.motion = 'idle'
  play.outcome = ''
  play.moving = false
  play.locked = false
}

export function arriveDigitalNext(play: DigitalPlay): 'next' | 'done' {
  if (play.index >= play.problems.length - 1) {
    play.moving = false
    play.motion = 'idle'
    play.outcome = ''
    play.pickedKey = ''
    play.settled = true
    play.locked = true
    play.showHint = false
    return 'done'
  }
  play.index += 1
  play.pickedKey = ''
  play.showHint = false
  play.motion = 'idle'
  play.outcome = ''
  play.moving = false
  play.locked = false
  return 'next'
}

export function digitalForDisk(play: DigitalPlay): DigitalPlay {
  const copy = JSON.parse(JSON.stringify(play)) as DigitalPlay
  if (copy.settled) {
    copy.moving = false
    copy.motion = 'idle'
    copy.outcome = ''
    copy.pickedKey = ''
    copy.locked = true
    copy.showHint = false
    return copy
  }
  if (copy.outcome === 'correct' || copy.motion === 'beep') {
    arriveDigitalNext(copy)
    return copy
  }
  if (copy.outcome === 'wrong' || copy.motion === 'shake') {
    restoreDigital(copy)
    return copy
  }
  copy.moving = false
  copy.motion = 'idle'
  copy.outcome = ''
  copy.pickedKey = ''
  copy.locked = false
  return copy
}

export function hasDigitalProgress(play: DigitalPlay | null | undefined): boolean {
  if (!play || play.settled) return false
  return (
    play.index > 0 ||
    play.showHint ||
    play.hintThisRound > 0 ||
    play.moving ||
    play.motion !== 'idle' ||
    play.wrongOnce.some(Boolean)
  )
}
