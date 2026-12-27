import { bowlForDisk, type BowlPlay } from '../logic/bowlMove'
import { clockForDisk, type ClockMotion, type ClockPlay } from '../logic/clockMove'
import { isClockProblem, type ClockProblem } from '../logic/clockProblem'
import { crocForDisk, isCrocSign, type CrocMotion, type CrocPlay } from '../logic/crocMove'
import { isCrocProblem, type CrocProblem } from '../logic/crocProblem'
import { digitalForDisk, type DigitalMotion, type DigitalPlay } from '../logic/digitalMove'
import { isDigitalProblem, type DigitalProblem } from '../logic/digitalProblem'
import { frogForDisk, type FrogPlay } from '../logic/frogMove'
import { isFrogProblem } from '../logic/frogProblem'
import { gridForDisk, type GridMotion, type GridPlay } from '../logic/gridMove'
import { isGridProblem, type GridProblem } from '../logic/gridProblem'
import { RANGE_LIMIT, RANGE_MAX, ROUND_SIZE, type Mode, type Op, type Problem } from '../logic/makeProblem'
import {
  EXTRA_PLAY_KINDS,
  isGameView,
  stickerKeyOf,
  type ExtraPlayKind,
  type GameView,
  type ModeStickerFields,
} from '../logic/modeRegistry'
import { seesawForDisk, type SeesawPlay } from '../logic/seesawMove'
import { seesawRight } from '../logic/seesawProblem'
import { shopForDisk, type ShopMotion, type ShopPlay } from '../logic/shopMove'
import {
  isShopCoin,
  isShopProblem,
  SHOP_MAX_TRAY,
  type ShopCoin,
  type ShopProblem,
} from '../logic/shopProblem'
import { squirrelForDisk, type SquirrelMotion, type SquirrelPlay } from '../logic/squirrelMove'
import { isSquirrelProblem, type SquirrelProblem } from '../logic/squirrelProblem'
import { isLegacyStickerEmoji, isStickerId, type StickerId } from '../logic/stickerPool'
import { tenboxForDisk, type TenboxMotion, type TenboxPlay } from '../logic/tenboxMove'
import { isTenboxProblem, type TenboxProblem } from '../logic/tenboxProblem'
import { trainForDisk, type TrainMotion, type TrainPlay } from '../logic/trainMove'
import { isTrainProblem, type TrainProblem } from '../logic/trainProblem'

// seesawRight 必须仍是 a：v3 档 play.right 存可变个数，idle 原点是 a 不是 answer。
export type { GameView }

export type PracticeSnapshot = {
  mode: Mode
  problems: Problem[]
  index: number
  input: string
  showHint: boolean
  settled: boolean
  wrongOnce: boolean[]
  hintOnce: boolean[]
  firstTryThisRound: number
  hintThisRound: number
  feedback: '' | 'wrong'
  stickerEmoji: string
  stickerId?: StickerId
}

export type PlaySnapshot = ModeStickerFields & {
  view: GameView
  practice: PracticeSnapshot
  seesaw: SeesawPlay | null
  bowl: BowlPlay | null
  frog: FrogPlay | null
  train?: TrainPlay | null
  croc?: CrocPlay | null
  squirrel?: SquirrelPlay | null
  tenbox?: TenboxPlay | null
  clock?: ClockPlay | null
  digital?: DigitalPlay | null
  shop?: ShopPlay | null
  grid?: GridPlay | null
}

type ExtraPlayMap = {
  seesaw: SeesawPlay
  bowl: BowlPlay
  frog: FrogPlay
  train: TrainPlay
  croc: CrocPlay
  squirrel: SquirrelPlay
  tenbox: TenboxPlay
  clock: ClockPlay
  digital: DigitalPlay
  shop: ShopPlay
  grid: GridPlay
}

type BasePlayFields<T, M extends string> = {
  problems: T[]
  index: number
  motion: M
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

const STICKERS = ['🌟', '🌸', '🌈', '🍀', '🎈', '🐠', '⭐', '🍉'] as const
const CORE_ALWAYS_KEYS = new Set<ExtraPlayKind>(['seesaw', 'bowl', 'frog'])

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object'
}

function isMode(value: unknown): value is Mode {
  return value === 'add' || value === 'sub' || value === 'mix'
}

function isOp(value: unknown): value is Op {
  return value === '+' || value === '-'
}

function isLegacyBusView(value: unknown): boolean {
  return value === 'bus' || value === 'busComplete'
}

function intIn(value: unknown, min: number, max: number): number | null {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) return null
  return value
}

function bools(value: unknown, len: number): boolean[] | null {
  if (!Array.isArray(value) || value.length !== len) return null
  if (!value.every((item) => item === true || item === false)) return null
  return value.slice()
}

function isDigitInput(value: unknown, maxLen = 2): value is string {
  return typeof value === 'string' && value.length <= maxLen && /^\d*$/.test(value)
}

function parseMotion<M extends string>(value: unknown, allowed: readonly M[]): M {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as M)
    : allowed[0]!
}

function parseProblem(raw: unknown, mode: Mode, max = RANGE_MAX): Problem | null {
  if (!isRecord(raw)) return null
  const a = intIn(raw.a, 0, max)
  const b = intIn(raw.b, 0, max)
  if (
    a == null ||
    b == null ||
    !isOp(raw.op) ||
    typeof raw.answer !== 'number' ||
    !Number.isInteger(raw.answer)
  ) {
    return null
  }
  const answer = raw.op === '+' ? a + b : a - b
  if (raw.answer !== answer || answer < 0 || answer > max) return null
  if (raw.op === '-' && a < b) return null
  if (mode === 'add' && raw.op !== '+') return null
  if (mode === 'sub' && raw.op !== '-') return null
  return { a, b, op: raw.op, answer }
}

function parseUniqueMathProblems(
  items: unknown[],
  mode: Mode,
  max: number,
  extraCheck?: (p: Problem) => boolean,
): Problem[] | null {
  const problems: Problem[] = []
  const keys = new Set<string>()
  for (const item of items) {
    const problem = parseProblem(item, mode, max)
    if (!problem || (extraCheck && !extraCheck(problem))) return null
    const key = `${problem.a}${problem.op}${problem.b}`
    if (keys.has(key)) return null
    keys.add(key)
    problems.push(problem)
  }
  return problems
}

/** 统一校验 11 种扩展玩法的公共回合状态字段，避免重复 11 遍相同分支。 */
function parseBasePlay<T, M extends string>(
  raw: unknown,
  parseProblems: (items: unknown[]) => T[] | null,
  motions: readonly M[],
): { rec: Record<string, unknown>; base: BasePlayFields<T, M> } | null {
  if (raw == null || !isRecord(raw)) return null
  if (!Array.isArray(raw.problems) || raw.problems.length !== ROUND_SIZE) return null
  const problems = parseProblems(raw.problems)
  if (!problems) return null
  const index = intIn(raw.index, 0, ROUND_SIZE - 1)
  const wrongOnce = bools(raw.wrongOnce, ROUND_SIZE)
  const hintOnce = bools(raw.hintOnce, ROUND_SIZE)
  const firstTryThisRound = intIn(raw.firstTryThisRound, 0, ROUND_SIZE)
  const hintThisRound = intIn(raw.hintThisRound, 0, ROUND_SIZE)
  if (
    index == null ||
    !wrongOnce ||
    !hintOnce ||
    firstTryThisRound == null ||
    hintThisRound == null ||
    (raw.accounted !== true && raw.accounted !== false) ||
    (raw.locked !== true && raw.locked !== false) ||
    (raw.outcome !== '' && raw.outcome !== 'correct' && raw.outcome !== 'wrong')
  ) {
    return null
  }
  return {
    rec: raw,
    base: {
      problems,
      index,
      motion: parseMotion(raw.motion, motions),
      outcome: raw.outcome,
      moving: raw.moving === true,
      settled: raw.settled === true,
      accounted: raw.accounted,
      locked: raw.locked,
      wrongOnce,
      hintOnce,
      firstTryThisRound,
      hintThisRound,
    },
  }
}

function parseList<T>(
  items: unknown[],
  check: (item: unknown) => item is T,
  clone: (item: T) => T,
): T[] | null {
  const out: T[] = []
  for (const item of items) {
    if (!check(item)) return null
    out.push(clone(item))
  }
  return out
}

function parsePractice(raw: unknown, mode: Mode): PracticeSnapshot | null {
  if (!isRecord(raw) || raw.mode !== mode || !isMode(raw.mode)) return null
  if (!Array.isArray(raw.problems) || raw.problems.length !== ROUND_SIZE) return null
  const problems = parseUniqueMathProblems(raw.problems, mode, RANGE_LIMIT)
  if (!problems) return null
  const index = intIn(raw.index, 0, ROUND_SIZE - 1)
  const wrongOnce = bools(raw.wrongOnce, ROUND_SIZE)
  const hintOnce = bools(raw.hintOnce, ROUND_SIZE)
  const firstTryThisRound = intIn(raw.firstTryThisRound, 0, ROUND_SIZE)
  const hintThisRound = intIn(raw.hintThisRound, 0, ROUND_SIZE)
  if (
    index == null ||
    !isDigitInput(raw.input, 3) ||
    (raw.showHint !== true && raw.showHint !== false) ||
    !wrongOnce ||
    !hintOnce ||
    firstTryThisRound == null ||
    hintThisRound == null ||
    (raw.feedback !== '' && raw.feedback !== 'wrong')
  ) {
    return null
  }
  const stickerEmoji = isLegacyStickerEmoji(raw.stickerEmoji) ? raw.stickerEmoji : STICKERS[0]
  const stickerId = isStickerId(raw.stickerId) ? raw.stickerId : undefined
  return {
    mode,
    problems,
    index,
    input: raw.input,
    showHint: raw.showHint,
    settled: raw.settled === true,
    wrongOnce,
    hintOnce,
    firstTryThisRound,
    hintThisRound,
    feedback: raw.feedback,
    stickerEmoji,
    ...(stickerId ? { stickerId } : {}),
  }
}

export function emptyPractice(
  mode: Mode,
  problems: Problem[],
  stickerEmoji: string = STICKERS[0],
): PracticeSnapshot {
  return {
    mode,
    problems,
    index: 0,
    input: '',
    showHint: false,
    settled: false,
    wrongOnce: Array.from({ length: ROUND_SIZE }, () => false),
    hintOnce: Array.from({ length: ROUND_SIZE }, () => false),
    firstTryThisRound: 0,
    hintThisRound: 0,
    feedback: '',
    stickerEmoji,
  }
}

/** 各玩法快照解析器注册表：新增玩法只需在此补一条 codec。 */
const EXTRA_PLAY_PARSERS: { [K in ExtraPlayKind]: (raw: unknown) => ExtraPlayMap[K] | null } = {
  seesaw(raw) {
    const parsed = parseBasePlay(raw, (items) => parseUniqueMathProblems(items, 'mix', RANGE_MAX), [
      'idle',
      'apply',
      'hold',
      'restore',
      'level',
      'cheer',
    ] as const)
    if (!parsed || !isDigitInput(parsed.rec.input)) return null
    const right = intIn(parsed.rec.right, 0, 10)
    if (right == null) return null
    const play: SeesawPlay = { ...parsed.base, input: parsed.rec.input, right }
    const origin = seesawRight(play.problems[play.index]!)
    if (!play.settled && play.motion === 'idle' && play.outcome === '' && play.right !== origin) return null
    return seesawForDisk(play)
  },
  bowl(raw) {
    const parsed = parseBasePlay(raw, (items) => parseUniqueMathProblems(items, 'mix', RANGE_MAX), [
      'idle',
      'cheer',
      'shake',
    ] as const)
    if (!parsed || !isDigitInput(parsed.rec.input)) return null
    return bowlForDisk({ ...parsed.base, input: parsed.rec.input, intro: '' })
  },
  frog(raw) {
    const parsed = parseBasePlay(
      raw,
      (items) => parseUniqueMathProblems(items, 'mix', RANGE_MAX, isFrogProblem),
      ['idle', 'hop', 'cheer', 'splash', 'return'] as const,
    )
    if (!parsed) return null
    const picked = intIn(parsed.rec.picked, 0, 10)
    const pad = intIn(parsed.rec.pad, 1, 10)
    if (picked == null || pad == null) return null
    return frogForDisk({ ...parsed.base, picked, pad, hopStep: 0 })
  },
  train(raw) {
    const parsed = parseBasePlay<TrainProblem, TrainMotion>(
      raw,
      (items) =>
        parseList(items, isTrainProblem, (p) => ({ target: p.target, cars: p.cars.map((c) => ({ ...c })) })),
      ['idle', 'depart', 'short', 'over'],
    )
    if (
      !parsed ||
      !Array.isArray(parsed.rec.picked) ||
      parsed.rec.picked.some((id) => typeof id !== 'string')
    ) {
      return null
    }
    return trainForDisk({ ...parsed.base, picked: parsed.rec.picked as string[] })
  },
  croc(raw) {
    const parsed = parseBasePlay<CrocProblem, CrocMotion>(
      raw,
      (items) =>
        parseList(items, isCrocProblem, (p) => ({
          left: { ...p.left },
          right: { ...p.right },
          answer: p.answer,
        })),
      ['idle', 'chomp', 'shake'],
    )
    if (!parsed) return null
    const picked = parsed.rec.picked === '' || isCrocSign(parsed.rec.picked) ? parsed.rec.picked : null
    if (picked == null) return null
    return crocForDisk({ ...parsed.base, picked, showHint: parsed.rec.showHint === true })
  },
  squirrel(raw) {
    const parsed = parseBasePlay<SquirrelProblem, SquirrelMotion>(
      raw,
      (items) => parseList(items, isSquirrelProblem, (p) => ({ ...p })),
      ['idle', 'cheer', 'shake'],
    )
    if (!parsed || !isDigitInput(parsed.rec.input)) return null
    return squirrelForDisk({
      ...parsed.base,
      input: parsed.rec.input,
      showHint: parsed.rec.showHint === true,
    })
  },
  tenbox(raw) {
    const parsed = parseBasePlay<TenboxProblem, TenboxMotion>(
      raw,
      (items) => parseList(items, isTenboxProblem, (p) => ({ ...p })),
      ['idle', 'cheer', 'shake'],
    )
    if (!parsed || !isDigitInput(parsed.rec.input)) return null
    return tenboxForDisk({ ...parsed.base, input: parsed.rec.input, showHint: parsed.rec.showHint === true })
  },
  clock(raw) {
    const parsed = parseBasePlay<ClockProblem, ClockMotion>(
      raw,
      (items) =>
        parseList(items, isClockProblem, (p) => ({
          target: { ...p.target },
          choices: p.choices.map((c) => ({ ...c })),
        })),
      ['idle', 'ring', 'shake'],
    )
    if (!parsed) return null
    return clockForDisk({
      ...parsed.base,
      pickedKey: typeof parsed.rec.pickedKey === 'string' ? parsed.rec.pickedKey : '',
      showHint: parsed.rec.showHint === true,
    })
  },
  digital(raw) {
    const parsed = parseBasePlay<DigitalProblem, DigitalMotion>(
      raw,
      (items) =>
        parseList(items, isDigitalProblem, (p) => ({
          target: { ...p.target },
          choices: p.choices.map((c) => ({ ...c })),
        })),
      ['idle', 'beep', 'shake'],
    )
    if (!parsed) return null
    return digitalForDisk({
      ...parsed.base,
      pickedKey: typeof parsed.rec.pickedKey === 'string' ? parsed.rec.pickedKey : '',
      showHint: parsed.rec.showHint === true,
    })
  },
  shop(raw) {
    const parsed = parseBasePlay<ShopProblem, ShopMotion>(
      raw,
      (items) => parseList(items, isShopProblem, (p) => ({ ...p })),
      ['idle', 'cheer', 'short', 'over'],
    )
    if (!parsed || !Array.isArray(parsed.rec.tray) || parsed.rec.tray.length > SHOP_MAX_TRAY) return null
    const tray: ShopCoin[] = []
    for (const coin of parsed.rec.tray) {
      if (!isShopCoin(coin)) return null
      tray.push(coin)
    }
    return shopForDisk({ ...parsed.base, tray, showHint: parsed.rec.showHint === true })
  },
  grid(raw) {
    const parsed = parseBasePlay<GridProblem, GridMotion>(
      raw,
      (items) =>
        parseList(items, isGridProblem, (p) =>
          p.kind === 'cross' ? { ...p } : { ...p, values: p.values.slice() },
        ),
      ['idle', 'cheer', 'shake'],
    )
    if (!parsed || !isDigitInput(parsed.rec.input)) return null
    return gridForDisk({ ...parsed.base, input: parsed.rec.input, showHint: parsed.rec.showHint === true })
  },
}

export function parsePlay(raw: unknown, mode: Mode): PlaySnapshot | null {
  if (!isRecord(raw)) return null
  const legacyBus = isLegacyBusView(raw.view)
  if (!legacyBus && !isGameView(raw.view)) return null
  const practice = parsePractice(raw.practice, mode)
  if (!practice) return null

  const parsedExtra: Partial<{ [K in ExtraPlayKind]: ExtraPlayMap[K] | null }> = {}
  for (const kind of EXTRA_PLAY_KINDS) {
    if (raw[kind] != null) {
      const value = EXTRA_PLAY_PARSERS[kind](raw[kind])
      if (value) {
        ;(parsedExtra as Record<string, unknown>)[kind] = value
      } else if (kind === 'seesaw') {
        // v2 旧跷跷板档（无 right 或 right 存得数）：整段舍弃回算术
        if (raw.view === 'seesaw' || raw.view === 'seesawComplete') {
          return {
            view: practice.settled ? 'complete' : 'practice',
            practice,
            seesaw: null,
            bowl: null,
            frog: null,
          }
        }
        parsedExtra.seesaw = null
      } else {
        ;(parsedExtra as Record<string, unknown>)[kind] = null
      }
    } else {
      ;(parsedExtra as Record<string, unknown>)[kind] = null
    }
  }

  let view: GameView = legacyBus ? (practice.settled ? 'complete' : 'practice') : (raw.view as GameView)
  for (const kind of EXTRA_PLAY_KINDS) {
    const play = parsedExtra[kind]
    const completeView = `${kind}Complete` as GameView
    if (view === kind || view === completeView) {
      if (!play) {
        view = practice.settled ? 'complete' : 'practice'
      } else if (view === completeView && !play.settled) {
        view = kind
      } else if (view === kind && play.settled) {
        view = completeView
      }
    }
  }
  if (view === 'complete' && !practice.settled) return null

  const out: Record<string, unknown> = {
    view,
    practice,
    seesaw: parsedExtra.seesaw ?? null,
    bowl: parsedExtra.bowl ?? null,
    frog: parsedExtra.frog ?? null,
  }
  for (const kind of EXTRA_PLAY_KINDS) {
    if (!CORE_ALWAYS_KEYS.has(kind) && parsedExtra[kind]) {
      out[kind] = parsedExtra[kind]
    }
    const sk = stickerKeyOf(kind)
    if (isStickerId(raw[sk])) {
      out[sk] = raw[sk]
    }
  }
  return out as PlaySnapshot
}

export function livePractice(state: {
  mode: Mode
  problems: Problem[]
  index: number
  input: string
  showHint: boolean
  settled: boolean
  wrongOnce: boolean[]
  hintOnce: boolean[]
  firstTryThisRound: number
  hintThisRound: number
  feedback: '' | 'wrong'
  stickerEmoji: string
  stickerId?: StickerId | ''
}): PracticeSnapshot {
  const stickerId = isStickerId(state.stickerId) ? state.stickerId : undefined
  return {
    mode: state.mode,
    problems: state.problems.map((item) => ({ ...item })),
    index: state.index,
    input: state.input,
    showHint: state.showHint,
    settled: state.settled,
    wrongOnce: state.wrongOnce.slice(),
    hintOnce: state.hintOnce.slice(),
    firstTryThisRound: state.firstTryThisRound,
    hintThisRound: state.hintThisRound,
    feedback: state.feedback,
    stickerEmoji: state.stickerEmoji,
    ...(stickerId ? { stickerId } : {}),
  }
}

export function gameViewFrom(view: string, openedView: string | null, settled: boolean): GameView {
  const source = view === 'settings' ? (openedView ?? (settled ? 'complete' : 'practice')) : view
  if (isGameView(source)) return source
  return settled ? 'complete' : 'practice'
}
