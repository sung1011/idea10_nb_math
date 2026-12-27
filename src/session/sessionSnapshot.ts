import { isDailyLimit } from '../logic/dailyPlay'
import type { LearningReport } from '../logic/learningState'
import { bowlForDisk, createBowlPlay, hasBowlProgress, type BowlPlay } from '../logic/bowlMove'
import { clockForDisk, hasClockProgress, type ClockPlay } from '../logic/clockMove'
import type { ClockFilter } from '../logic/clockProblem'
import { createCrocPlay, crocForDisk, hasCrocProgress, type CrocPlay } from '../logic/crocMove'
import { makeCrocRound } from '../logic/crocProblem'
import { digitalForDisk, hasDigitalProgress, type DigitalPlay } from '../logic/digitalMove'
import { frogForDisk, hasFrogProgress, type FrogPlay } from '../logic/frogMove'
import { gridForDisk, hasGridProgress, type GridPlay } from '../logic/gridMove'
import { makeNoZeroRound, normalizeRange, ROUND_SIZE, type Mode, type Problem } from '../logic/makeProblem'
import { hasSeesawProgress, seesawForDisk, type SeesawPlay } from '../logic/seesawMove'
import { hasShopProgress, shopForDisk, type ShopPlay } from '../logic/shopMove'
import type { ShopFilter } from '../logic/shopProblem'
import {
  createSquirrelPlay,
  hasSquirrelProgress,
  squirrelForDisk,
  type SquirrelPlay,
} from '../logic/squirrelMove'
import { makeSquirrelRound } from '../logic/squirrelProblem'
import {
  EXTRA_PLAY_KINDS,
  MODE_BY_KIND,
  MODE_REGISTRY,
  playKindOf,
  stickerKeyOf,
  type PlayKind,
  type StickerMap,
  type View,
} from '../logic/modeRegistry'
import { isStickerId, parseStickerCounts, type StickerBag } from '../logic/stickerPool'
import { createTenboxPlay, hasTenboxProgress, tenboxForDisk, type TenboxPlay } from '../logic/tenboxMove'
import { makeTenboxRound } from '../logic/tenboxProblem'
import { hasTrainProgress, trainForDisk, type TrainPlay } from '../logic/trainMove'
import { STORAGE_VERSION, type SaveData } from '../storage/appStorage'
import { emptyPractice, gameViewFrom, livePractice, type PlaySnapshot } from '../storage/playSnapshot'

export type { View }

export type AppState = {
  view: View
  albumOpen: boolean
  mode: Mode
  clockFilter: ClockFilter
  shopFilter: ShopFilter
  problems: Problem[]
  index: number
  input: string
  showHint: boolean
  locked: boolean
  settled: boolean
  wrongOnce: boolean[]
  hintOnce: boolean[]
  firstTryThisRound: number
  hintThisRound: number
  stats: SaveData
  writable: boolean
  storageMessage: string
  feedback: '' | 'wrong'
  resetConfirming: boolean
  settingsOpenedMode: Mode | null
  settingsOpenedView: View | null
  stickerEmoji: string
  stickers: StickerMap
  stickerBag: StickerBag
  /** 今日已完成轮数（所有玩法合计） */
  todayRounds: number
  /** 家长今日已解锁，不再提醒休息 */
  restUnlocked: boolean
  /** 正在显示休息提醒 */
  restPrompt: boolean
  /** 近 7 天学习报告（供家长设置页展示） */
  learningReport: LearningReport
  seesaw: SeesawPlay | null
  bowl: BowlPlay | null
  frog: FrogPlay | null
  train: TrainPlay | null
  croc: CrocPlay | null
  squirrel: SquirrelPlay | null
  tenbox: TenboxPlay | null
  clock: ClockPlay | null
  digital: DigitalPlay | null
  shop: ShopPlay | null
  grid: GridPlay | null
}

export function hasRoundProgress(state: AppState): boolean {
  if (state.settled) return false
  return (
    state.index > 0 ||
    state.input !== '' ||
    state.showHint ||
    state.hintThisRound > 0 ||
    state.feedback === 'wrong' ||
    state.wrongOnce.some(Boolean)
  )
}

export function hasBusyProgress(state: AppState): boolean {
  return (
    hasRoundProgress(state) ||
    hasSeesawProgress(state.seesaw) ||
    hasBowlProgress(state.bowl) ||
    hasFrogProgress(state.frog) ||
    hasTrainProgress(state.train) ||
    hasCrocProgress(state.croc) ||
    hasSquirrelProgress(state.squirrel) ||
    hasTenboxProgress(state.tenbox) ||
    hasClockProgress(state.clock) ||
    hasDigitalProgress(state.digital) ||
    hasShopProgress(state.shop) ||
    hasGridProgress(state.grid)
  )
}

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  if (target.isContentEditable) return true
  return Boolean(target.closest('input, textarea, select, [contenteditable="true"]'))
}

export function totalCompletedRounds(stats: SaveData): number {
  let total = stats.busTripsCompleted
  const rec = stats as Record<string, unknown>
  for (const mode of MODE_REGISTRY) {
    const val = rec[mode.roundsStatKey]
    if (typeof val === 'number') total += val
  }
  return total
}

export function statsOnly(data: SaveData): SaveData {
  const trainRounds = data.trainRoundsCompleted ?? 0
  const trainFirst = data.trainFirstTryCorrect ?? 0
  const trainHints = data.trainHintCount ?? 0
  const crocRounds = data.crocRoundsCompleted ?? 0
  const crocFirst = data.crocFirstTryCorrect ?? 0
  const crocHints = data.crocHintCount ?? 0
  const squirrelRounds = data.squirrelRoundsCompleted ?? 0
  const squirrelFirst = data.squirrelFirstTryCorrect ?? 0
  const squirrelHints = data.squirrelHintCount ?? 0
  const tenboxRounds = data.tenboxRoundsCompleted ?? 0
  const tenboxFirst = data.tenboxFirstTryCorrect ?? 0
  const tenboxHints = data.tenboxHintCount ?? 0
  const clockRounds = data.clockRoundsCompleted ?? 0
  const clockFirst = data.clockFirstTryCorrect ?? 0
  const clockHints = data.clockHintCount ?? 0
  const digitalRounds = data.digitalRoundsCompleted ?? 0
  const digitalFirst = data.digitalFirstTryCorrect ?? 0
  const digitalHints = data.digitalHintCount ?? 0
  const shopRounds = data.shopRoundsCompleted ?? 0
  const shopFirst = data.shopFirstTryCorrect ?? 0
  const shopHints = data.shopHintCount ?? 0
  const gridRounds = data.gridRoundsCompleted ?? 0
  const gridFirst = data.gridFirstTryCorrect ?? 0
  const gridHints = data.gridHintCount ?? 0
  return {
    version: STORAGE_VERSION,
    mode: data.mode,
    rangeMax: normalizeRange(data.rangeMax),
    roundsCompleted: data.roundsCompleted,
    firstTryCorrect: data.firstTryCorrect,
    hintUsed: data.hintUsed,
    stickerCount: data.stickerCount,
    busTripsCompleted: data.busTripsCompleted,
    busSoloCompleted: data.busSoloCompleted,
    busAdjustCount: data.busAdjustCount,
    busHintCount: data.busHintCount,
    seesawRoundsCompleted: data.seesawRoundsCompleted ?? 0,
    seesawFirstTryCorrect: data.seesawFirstTryCorrect ?? 0,
    seesawHintCount: data.seesawHintCount ?? 0,
    bowlRoundsCompleted: data.bowlRoundsCompleted ?? 0,
    bowlFirstTryCorrect: data.bowlFirstTryCorrect ?? 0,
    bowlHintCount: data.bowlHintCount ?? 0,
    frogRoundsCompleted: data.frogRoundsCompleted ?? 0,
    frogFirstTryCorrect: data.frogFirstTryCorrect ?? 0,
    frogHintCount: data.frogHintCount ?? 0,
    ...(trainRounds > 0 ? { trainRoundsCompleted: trainRounds } : {}),
    ...(trainFirst > 0 ? { trainFirstTryCorrect: trainFirst } : {}),
    ...(trainHints > 0 ? { trainHintCount: trainHints } : {}),
    ...(crocRounds > 0 ? { crocRoundsCompleted: crocRounds } : {}),
    ...(crocFirst > 0 ? { crocFirstTryCorrect: crocFirst } : {}),
    ...(crocHints > 0 ? { crocHintCount: crocHints } : {}),
    ...(squirrelRounds > 0 ? { squirrelRoundsCompleted: squirrelRounds } : {}),
    ...(squirrelFirst > 0 ? { squirrelFirstTryCorrect: squirrelFirst } : {}),
    ...(squirrelHints > 0 ? { squirrelHintCount: squirrelHints } : {}),
    ...(tenboxRounds > 0 ? { tenboxRoundsCompleted: tenboxRounds } : {}),
    ...(tenboxFirst > 0 ? { tenboxFirstTryCorrect: tenboxFirst } : {}),
    ...(tenboxHints > 0 ? { tenboxHintCount: tenboxHints } : {}),
    ...(clockRounds > 0 ? { clockRoundsCompleted: clockRounds } : {}),
    ...(clockFirst > 0 ? { clockFirstTryCorrect: clockFirst } : {}),
    ...(clockHints > 0 ? { clockHintCount: clockHints } : {}),
    ...(digitalRounds > 0 ? { digitalRoundsCompleted: digitalRounds } : {}),
    ...(digitalFirst > 0 ? { digitalFirstTryCorrect: digitalFirst } : {}),
    ...(digitalHints > 0 ? { digitalHintCount: digitalHints } : {}),
    ...(shopRounds > 0 ? { shopRoundsCompleted: shopRounds } : {}),
    ...(shopFirst > 0 ? { shopFirstTryCorrect: shopFirst } : {}),
    ...(shopHints > 0 ? { shopHintCount: shopHints } : {}),
    ...(gridRounds > 0 ? { gridRoundsCompleted: gridRounds } : {}),
    ...(gridFirst > 0 ? { gridFirstTryCorrect: gridFirst } : {}),
    ...(gridHints > 0 ? { gridHintCount: gridHints } : {}),
    stickerBag: data.stickerBag ?? [],
    stickerBagNext: data.stickerBagNext ?? 0,
    ...(data.unlockedStickers && data.unlockedStickers.length > 0
      ? { unlockedStickers: data.unlockedStickers }
      : {}),
    ...(() => {
      const counts = parseStickerCounts(data.stickerCounts)
      return Object.keys(counts).length > 0 ? { stickerCounts: counts } : {}
    })(),
    ...(data.missedKeys && data.missedKeys.length > 0 ? { missedKeys: data.missedKeys } : {}),
    ...(data.soundEnabled === false ? { soundEnabled: false } : {}),
    ...(data.calmMotion === true ? { calmMotion: true } : {}),
    ...(data.adaptiveEnabled === false ? { adaptiveEnabled: false } : {}),
    ...(isDailyLimit(data.dailyLimit) ? { dailyLimit: data.dailyLimit } : {}),
    play: data.play ?? null,
  }
}

export function playProgressMap(state: AppState): Partial<Record<PlayKind, number>> {
  const out: Partial<Record<PlayKind, number>> = {}
  if (hasRoundProgress(state)) out.practice = state.index + 1
  if (state.seesaw && hasSeesawProgress(state.seesaw)) out.seesaw = state.seesaw.index + 1
  if (state.bowl && hasBowlProgress(state.bowl)) out.bowl = state.bowl.index + 1
  if (state.frog && hasFrogProgress(state.frog)) out.frog = state.frog.index + 1
  if (state.train && hasTrainProgress(state.train)) out.train = state.train.index + 1
  if (state.croc && hasCrocProgress(state.croc)) out.croc = state.croc.index + 1
  if (state.squirrel && hasSquirrelProgress(state.squirrel)) out.squirrel = state.squirrel.index + 1
  if (state.tenbox && hasTenboxProgress(state.tenbox)) out.tenbox = state.tenbox.index + 1
  if (state.clock && hasClockProgress(state.clock)) out.clock = state.clock.index + 1
  if (state.digital && hasDigitalProgress(state.digital)) out.digital = state.digital.index + 1
  if (state.shop && hasShopProgress(state.shop)) out.shop = state.shop.index + 1
  if (state.grid && hasGridProgress(state.grid)) out.grid = state.grid.index + 1
  return out
}

export function buildPlaySnapshot(
  state: AppState,
  makePracticeRound: () => Problem[],
  rng: () => number,
): PlaySnapshot {
  const pendingMode =
    state.view === 'settings' && state.settingsOpenedMode != null && state.settingsOpenedMode !== state.mode
  const opened = state.settingsOpenedView
  const openedKind = opened ? playKindOf(opened) : null
  const resetOpened = pendingMode && openedKind != null && MODE_BY_KIND[openedKind].resetOnModeChange
  const view = gameViewFrom(
    resetOpened ? openedKind : state.view,
    resetOpened ? openedKind : opened,
    pendingMode ? false : state.settled,
  )
  const practice = pendingMode
    ? emptyPractice(state.mode, makePracticeRound(), state.stickerEmoji)
    : livePractice({ ...state, stickerId: state.stickers.practice })
  const seesaw = state.seesaw ? seesawForDisk(state.seesaw) : null
  const bowl = pendingMode
    ? state.bowl
      ? createBowlPlay(makeNoZeroRound(state.mode, ROUND_SIZE, rng))
      : null
    : state.bowl
      ? bowlForDisk(state.bowl)
      : null
  const frog = state.frog ? frogForDisk(state.frog) : null
  const train = state.train ? trainForDisk(state.train) : null
  const croc = pendingMode
    ? state.croc
      ? createCrocPlay(makeCrocRound(state.mode, rng))
      : null
    : state.croc
      ? crocForDisk(state.croc)
      : null
  const squirrel = pendingMode
    ? state.squirrel
      ? createSquirrelPlay(makeSquirrelRound(state.mode, rng))
      : null
    : state.squirrel
      ? squirrelForDisk(state.squirrel)
      : null
  const tenbox = pendingMode
    ? state.tenbox
      ? createTenboxPlay(makeTenboxRound(state.mode, rng))
      : null
    : state.tenbox
      ? tenboxForDisk(state.tenbox)
      : null
  const clock = state.clock ? clockForDisk(state.clock) : null
  const digital = state.digital ? digitalForDisk(state.digital) : null
  const shop = state.shop ? shopForDisk(state.shop) : null
  const grid = state.grid ? gridForDisk(state.grid) : null
  const out: Record<string, unknown> = {
    view,
    practice,
    seesaw,
    bowl,
    frog,
    ...(train ? { train } : {}),
    ...(croc ? { croc } : {}),
    ...(squirrel ? { squirrel } : {}),
    ...(tenbox ? { tenbox } : {}),
    ...(clock ? { clock } : {}),
    ...(digital ? { digital } : {}),
    ...(shop ? { shop } : {}),
    ...(grid ? { grid } : {}),
  }
  for (const kind of EXTRA_PLAY_KINDS) {
    const id = state.stickers[kind]
    if (isStickerId(id)) out[stickerKeyOf(kind)] = id
  }
  return out as PlaySnapshot
}
