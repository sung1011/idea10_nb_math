import { parseInput, ROUND_SIZE } from './makeProblem'
import { isTenboxProblem, type TenboxProblem } from './tenboxProblem'

export type TenboxMotion = 'idle' | 'cheer' | 'shake'

export const TENBOX_CHEER_MS = 1000
export const TENBOX_SHAKE_MS = 860

export type TenboxPlay = {
  problems: TenboxProblem[]
  index: number
  input: string
  /** 是否展开凑十/破十拆解动画（只演示拆解，绝不提前展示最终答案数字） */
  showHint: boolean
  motion: TenboxMotion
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

export type TenboxConfirmResult = 'empty' | 'locked' | 'correct' | 'wrong'

export function currentTenboxProblem(play: TenboxPlay): TenboxProblem {
  const p = play.problems[play.index]
  if (!p) throw new Error('没有当前凑十箱题目')
  return p
}

export function createTenboxPlay(problems: TenboxProblem[]): TenboxPlay {
  if (problems.length !== ROUND_SIZE) throw new Error('凑十箱必须 10 题')
  if (!problems.every(isTenboxProblem)) throw new Error('凑十箱题目不合法')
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

export function tapTenboxDigit(play: TenboxPlay, digit: string): boolean {
  if (play.moving || play.settled || play.locked) return false
  if (!/^\d$/.test(digit)) return false
  // 20 以内答案：若已输入 1，再按任意数字组成 10..19；若已输入 2 且按 0 组成 20；其余直接替换
  if (play.input === '1') {
    play.input = `1${digit}`
  } else if (play.input === '2' && digit === '0') {
    play.input = '20'
  } else {
    play.input = digit
  }
  return true
}

export function tapTenboxDelete(play: TenboxPlay): boolean {
  if (play.moving || play.settled || play.locked) return false
  if (play.input === '') return false
  play.input = play.input.slice(0, -1)
  return true
}

export function toggleTenboxHint(play: TenboxPlay): boolean {
  if (play.settled || play.moving || play.locked) return false
  play.showHint = !play.showHint
  if (play.showHint && !play.hintOnce[play.index]) {
    play.hintOnce[play.index] = true
    play.hintThisRound += 1
  }
  return true
}

export function confirmTenbox(play: TenboxPlay): TenboxConfirmResult {
  if (play.moving || play.settled || play.locked) return 'locked'
  const typed = parseInput(play.input)
  if (typed == null) return 'empty'
  const problem = currentTenboxProblem(play)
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

export function restoreTenbox(play: TenboxPlay): void {
  play.input = ''
  play.motion = 'idle'
  play.outcome = ''
  play.moving = false
  play.locked = false
}

export function arriveTenboxNext(play: TenboxPlay): 'next' | 'done' {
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

export function tenboxForDisk(play: TenboxPlay): TenboxPlay {
  const copy = JSON.parse(JSON.stringify(play)) as TenboxPlay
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
    arriveTenboxNext(copy)
    return copy
  }
  if (copy.outcome === 'wrong' || copy.motion === 'shake') {
    restoreTenbox(copy)
    return copy
  }
  copy.moving = false
  copy.motion = 'idle'
  copy.outcome = ''
  copy.locked = false
  return copy
}

export function hasTenboxProgress(play: TenboxPlay | null | undefined): boolean {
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
