import { ROUND_SIZE } from './makeProblem'
import {
  isShopCoin,
  isShopProblem,
  SHOP_MAX_TRAY,
  type ShopCoin,
  type ShopProblem,
} from './shopProblem'

export type ShopMotion = 'idle' | 'cheer' | 'short' | 'over'

export const SHOP_CHEER_MS = 1000
export const SHOP_HOLD_MS = 920

export type ShopPlay = {
  problems: ShopProblem[]
  index: number
  tray: ShopCoin[]
  showHint: boolean
  motion: ShopMotion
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

export type ShopConfirmResult = 'empty' | 'locked' | 'correct' | 'short' | 'over'

export function currentShopProblem(play: ShopPlay): ShopProblem {
  const p = play.problems[play.index]
  if (!p) throw new Error('没有当前小卖部题目')
  return p
}

export function trayTotal(play: ShopPlay): number {
  return play.tray.reduce((sum, coin) => sum + coin, 0)
}

export function createShopPlay(problems: ShopProblem[]): ShopPlay {
  if (problems.length !== ROUND_SIZE) throw new Error('小卖部必须 10 题')
  if (!problems.every(isShopProblem)) throw new Error('小卖部题目不合法')
  return {
    problems: problems.map((p) => ({ ...p })),
    index: 0,
    tray: [],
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

export function addShopCoin(play: ShopPlay, coin: ShopCoin): boolean {
  if (play.moving || play.settled || play.locked) return false
  if (!isShopCoin(coin)) return false
  if (play.tray.length >= SHOP_MAX_TRAY) return false
  play.tray.push(coin)
  return true
}

export function removeShopCoinAt(play: ShopPlay, idx: number): boolean {
  if (play.moving || play.settled || play.locked) return false
  if (!Number.isInteger(idx) || idx < 0 || idx >= play.tray.length) return false
  play.tray.splice(idx, 1)
  return true
}

export function undoShopCoin(play: ShopPlay): boolean {
  if (play.moving || play.settled || play.locked) return false
  if (play.tray.length === 0) return false
  play.tray.pop()
  return true
}

export function clearShopTray(play: ShopPlay): boolean {
  if (play.moving || play.settled || play.locked) return false
  if (play.tray.length === 0) return false
  play.tray = []
  return true
}

export function toggleShopHint(play: ShopPlay): boolean {
  if (play.settled || play.moving || play.locked) return false
  play.showHint = !play.showHint
  if (play.showHint && !play.hintOnce[play.index]) {
    play.hintOnce[play.index] = true
    play.hintThisRound += 1
  }
  return true
}

export function confirmShop(play: ShopPlay): ShopConfirmResult {
  if (play.moving || play.settled || play.locked) return 'locked'
  if (play.tray.length === 0) return 'empty'
  const problem = currentShopProblem(play)
  const sum = trayTotal(play)
  play.locked = true
  play.moving = true
  if (sum === problem.target) {
    if (!play.wrongOnce[play.index]) play.firstTryThisRound += 1
    play.outcome = 'correct'
    play.motion = 'cheer'
    return 'correct'
  }
  play.wrongOnce[play.index] = true
  play.outcome = 'wrong'
  play.motion = sum < problem.target ? 'short' : 'over'
  return sum < problem.target ? 'short' : 'over'
}

/** 答错后保留托盘已有硬币，方便孩子直接添一枚或点掉一枚微调 */
export function restoreShop(play: ShopPlay): void {
  play.motion = 'idle'
  play.outcome = ''
  play.moving = false
  play.locked = false
}

export function arriveShopNext(play: ShopPlay): 'next' | 'done' {
  if (play.index >= play.problems.length - 1) {
    play.moving = false
    play.motion = 'idle'
    play.outcome = ''
    play.settled = true
    play.locked = true
    play.tray = []
    play.showHint = false
    return 'done'
  }
  play.index += 1
  play.tray = []
  play.showHint = false
  play.motion = 'idle'
  play.outcome = ''
  play.moving = false
  play.locked = false
  return 'next'
}

export function shopForDisk(play: ShopPlay): ShopPlay {
  const copy = JSON.parse(JSON.stringify(play)) as ShopPlay
  if (copy.settled) {
    copy.moving = false
    copy.motion = 'idle'
    copy.outcome = ''
    copy.locked = true
    copy.tray = []
    copy.showHint = false
    return copy
  }
  if (copy.outcome === 'correct' || copy.motion === 'cheer') {
    arriveShopNext(copy)
    return copy
  }
  if (copy.outcome === 'wrong' || copy.motion === 'short' || copy.motion === 'over') {
    restoreShop(copy)
    return copy
  }
  copy.moving = false
  copy.motion = 'idle'
  copy.outcome = ''
  copy.locked = false
  return copy
}

export function hasShopProgress(play: ShopPlay | null | undefined): boolean {
  if (!play || play.settled) return false
  return (
    play.index > 0 ||
    play.tray.length > 0 ||
    play.showHint ||
    play.hintThisRound > 0 ||
    play.moving ||
    play.motion !== 'idle' ||
    play.wrongOnce.some(Boolean)
  )
}
