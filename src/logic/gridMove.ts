import { parseInput, ROUND_SIZE } from './makeProblem'
import { isGridProblem, type GridProblem } from './gridProblem'

export type GridMotion = 'idle' | 'cheer' | 'shake'

export const GRID_CHEER_MS = 1000
export const GRID_SHAKE_MS = 860

export type GridPlay = {
  problems: GridProblem[]
  index: number
  input: string
  showHint: boolean
  motion: GridMotion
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

export type GridConfirmResult = 'empty' | 'locked' | 'correct' | 'wrong'

export function currentGridProblem(play: GridPlay): GridProblem {
  const p = play.problems[play.index]
  if (!p) throw new Error('没有当前百数表题目')
  return p
}

export function createGridPlay(problems: GridProblem[]): GridPlay {
  if (problems.length !== ROUND_SIZE) throw new Error('百数表必须 10 题')
  if (!problems.every(isGridProblem)) throw new Error('百数表题目不合法')
  return {
    problems: problems.map((p) =>
      p.kind === 'cross' ? { ...p } : { ...p, values: p.values.slice() },
    ),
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

export function tapGridDigit(play: GridPlay, digit: string): boolean {
  if (play.moving || play.settled || play.locked) return false
  if (!/^\d$/.test(digit)) return false
  // 答案在 1..99：最多 2 位；避免前导 0
  if (play.input === '' || play.input === '0') {
    play.input = digit
    return true
  }
  if (play.input.length >= 2) return false
  play.input += digit
  return true
}

export function tapGridDelete(play: GridPlay): boolean {
  if (play.moving || play.settled || play.locked) return false
  if (play.input === '') return false
  play.input = play.input.slice(0, -1)
  return true
}

export function toggleGridHint(play: GridPlay): boolean {
  if (play.settled || play.moving || play.locked) return false
  play.showHint = !play.showHint
  if (play.showHint && !play.hintOnce[play.index]) {
    play.hintOnce[play.index] = true
    play.hintThisRound += 1
  }
  return true
}

export function confirmGrid(play: GridPlay): GridConfirmResult {
  if (play.moving || play.settled || play.locked) return 'locked'
  const typed = parseInput(play.input)
  if (typed == null) return 'empty'
  const problem = currentGridProblem(play)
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

export function restoreGrid(play: GridPlay): void {
  play.input = ''
  play.motion = 'idle'
  play.outcome = ''
  play.moving = false
  play.locked = false
}

export function arriveGridNext(play: GridPlay): 'next' | 'done' {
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

export function gridForDisk(play: GridPlay): GridPlay {
  const copy = JSON.parse(JSON.stringify(play)) as GridPlay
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
    arriveGridNext(copy)
    return copy
  }
  if (copy.outcome === 'wrong' || copy.motion === 'shake') {
    restoreGrid(copy)
    return copy
  }
  copy.moving = false
  copy.motion = 'idle'
  copy.outcome = ''
  copy.locked = false
  return copy
}

export function hasGridProgress(play: GridPlay | null | undefined): boolean {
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
