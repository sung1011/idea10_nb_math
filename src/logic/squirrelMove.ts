import { parseInput, ROUND_SIZE } from './makeProblem'
import { isSquirrelProblem, type SquirrelProblem } from './squirrelProblem'

export type SquirrelMotion = 'idle' | 'cheer' | 'shake'

export const SQUIRREL_CHEER_MS = 1000
export const SQUIRREL_SHAKE_MS = 880

export type SquirrelPlay = {
  problems: SquirrelProblem[]
  index: number
  input: string
  /** 是否展开「第一步中间得数」记忆脚印提示（绝不泄露最终答案） */
  showHint: boolean
  motion: SquirrelMotion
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

export type SquirrelConfirmResult = 'empty' | 'locked' | 'correct' | 'wrong'

export function currentSquirrelProblem(play: SquirrelPlay): SquirrelProblem {
  const problem = play.problems[play.index]
  if (!problem) throw new Error('没有当前小松鼠题目')
  return problem
}

export function squirrelDoorOpen(play: SquirrelPlay): boolean {
  return play.motion === 'cheer'
}

export function createSquirrelPlay(problems: SquirrelProblem[]): SquirrelPlay {
  if (problems.length !== ROUND_SIZE) throw new Error('小松鼠必须 10 题')
  if (!problems.every(isSquirrelProblem)) throw new Error('小松鼠题目不合法')
  return {
    problems: problems.map((p) => ({ ...p })),
    index: 0,
    input: '',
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

export function tapSquirrelDigit(play: SquirrelPlay, digit: string): boolean {
  if (play.moving || play.settled || play.locked) return false
  if (!/^\d$/.test(digit)) return false
  play.input = play.input === '1' && digit === '0' ? '10' : digit
  return true
}

export function tapSquirrelDelete(play: SquirrelPlay): boolean {
  if (play.moving || play.settled || play.locked) return false
  if (play.input === '') return false
  play.input = play.input.slice(0, -1)
  return true
}

export function toggleSquirrelHint(play: SquirrelPlay): boolean {
  if (play.settled || play.moving || play.locked) return false
  play.showHint = !play.showHint
  if (play.showHint && !play.hintOnce[play.index]) {
    play.hintOnce[play.index] = true
    play.hintThisRound += 1
  }
  return true
}

export function confirmSquirrel(play: SquirrelPlay): SquirrelConfirmResult {
  if (play.moving || play.settled || play.locked) return 'locked'
  const typed = parseInput(play.input)
  if (typed == null) return 'empty'
  const problem = currentSquirrelProblem(play)
  play.locked = true
  play.moving = true
  if (typed === problem.answer) {
    if (!play.wrongOnce[play.index]) play.firstTryThisRound += 1
    play.outcome = 'correct'
    play.motion = 'cheer'
    return 'correct'
  }
  play.wrongOnce[play.index] = true
  play.outcome = 'wrong'
  play.motion = 'shake'
  return 'wrong'
}

export function restoreSquirrel(play: SquirrelPlay): void {
  play.input = ''
  play.motion = 'idle'
  play.outcome = ''
  play.moving = false
  play.locked = false
}

export function arriveSquirrelNext(play: SquirrelPlay): 'next' | 'done' {
  if (play.index >= play.problems.length - 1) {
    play.moving = false
    play.motion = 'idle'
    play.outcome = ''
    play.settled = true
    play.locked = true
    play.input = ''
    play.showHint = false
    return 'done'
  }
  play.index += 1
  play.input = ''
  play.showHint = false
  play.motion = 'idle'
  play.outcome = ''
  play.moving = false
  play.locked = false
  return 'next'
}

export function squirrelForDisk(play: SquirrelPlay): SquirrelPlay {
  const copy = JSON.parse(JSON.stringify(play)) as SquirrelPlay
  if (copy.settled) {
    copy.moving = false
    copy.motion = 'idle'
    copy.outcome = ''
    copy.locked = true
    copy.input = ''
    copy.showHint = false
    return copy
  }
  if (copy.outcome === 'correct' || copy.motion === 'cheer') {
    arriveSquirrelNext(copy)
    return copy
  }
  if (copy.outcome === 'wrong' || copy.motion === 'shake') {
    restoreSquirrel(copy)
    return copy
  }
  copy.moving = false
  copy.motion = 'idle'
  copy.outcome = ''
  copy.locked = false
  return copy
}

export function hasSquirrelProgress(play: SquirrelPlay | null | undefined): boolean {
  if (!play || play.settled) return false
  return (
    play.index > 0 ||
    play.input !== '' ||
    play.showHint ||
    play.hintThisRound > 0 ||
    play.moving ||
    play.motion !== 'idle' ||
    play.wrongOnce.some(Boolean)
  )
}
