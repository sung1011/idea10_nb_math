import { ROUND_SIZE } from './makeProblem'
import { clockKey, isClockProblem, type ClockProblem } from './clockProblem'

export type ClockMotion = 'idle' | 'ring' | 'shake'

export const CLOCK_RING_MS = 1000
export const CLOCK_SHAKE_MS = 820

export type ClockPlay = {
  problems: ClockProblem[]
  index: number
  pickedKey: string
  showHint: boolean
  motion: ClockMotion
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

export type ClockChooseResult = 'locked' | 'invalid' | 'correct' | 'wrong'

export function currentClockProblem(play: ClockPlay): ClockProblem {
  const p = play.problems[play.index]
  if (!p) throw new Error('没有当前小闹钟题目')
  return p
}

export function createClockPlay(problems: ClockProblem[]): ClockPlay {
  if (problems.length !== ROUND_SIZE) throw new Error('小闹钟必须 10 题')
  if (!problems.every(isClockProblem)) throw new Error('小闹钟题目不合法')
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

export function toggleClockHint(play: ClockPlay): boolean {
  if (play.settled || play.moving || play.locked) return false
  play.showHint = !play.showHint
  if (play.showHint && !play.hintOnce[play.index]) {
    play.hintOnce[play.index] = true
    play.hintThisRound += 1
  }
  return true
}

export function chooseClockTime(play: ClockPlay, key: string): ClockChooseResult {
  if (play.moving || play.settled || play.locked) return 'locked'
  const problem = currentClockProblem(play)
  if (!problem.choices.some((c) => clockKey(c) === key)) return 'invalid'
  play.pickedKey = key
  play.locked = true
  play.moving = true
  if (key === clockKey(problem.target)) {
    if (!play.wrongOnce[play.index]) play.firstTryThisRound += 1
    play.outcome = 'correct'
    play.motion = 'ring'
    return 'correct'
  }
  play.wrongOnce[play.index] = true
  play.outcome = 'wrong'
  play.motion = 'shake'
  return 'wrong'
}

export function restoreClock(play: ClockPlay): void {
  play.pickedKey = ''
  play.motion = 'idle'
  play.outcome = ''
  play.moving = false
  play.locked = false
}

export function arriveClockNext(play: ClockPlay): 'next' | 'done' {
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

export function clockForDisk(play: ClockPlay): ClockPlay {
  const copy = JSON.parse(JSON.stringify(play)) as ClockPlay
  if (copy.settled) {
    copy.moving = false
    copy.motion = 'idle'
    copy.outcome = ''
    copy.pickedKey = ''
    copy.locked = true
    copy.showHint = false
    return copy
  }
  if (copy.outcome === 'correct' || copy.motion === 'ring') {
    arriveClockNext(copy)
    return copy
  }
  if (copy.outcome === 'wrong' || copy.motion === 'shake') {
    restoreClock(copy)
    return copy
  }
  copy.moving = false
  copy.motion = 'idle'
  copy.outcome = ''
  copy.pickedKey = ''
  copy.locked = false
  return copy
}

export function hasClockProgress(play: ClockPlay | null | undefined): boolean {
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
