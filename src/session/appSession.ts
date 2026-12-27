import { reactive } from 'vue'
import { clearAcked } from '../logic/appVersion'
import {
  clearDaily,
  isDailyLimit,
  localDateKey,
  readDaily,
  restMessage,
  shouldRemindRest,
  writeDaily,
  type DailyLimit,
} from '../logic/dailyPlay'
import {
  buildLearningReport,
  clearLearning,
  difficultyFor as learningDifficultyFor,
  emptyLearning,
  missedFor as learningMissedFor,
  mistakeTagForMath,
  readLearning,
  recordLearningRound,
  updateKeyPool,
  writeLearning,
} from '../logic/learningState'
import {
  BOWL_BOUNCE_MS,
  BOWL_CELEBRATE_MS,
  BOWL_COVER_MS,
  BOWL_SHAKE_MS,
} from '../logic/bowlMove'
import { CLOCK_RING_MS, CLOCK_SHAKE_MS } from '../logic/clockMove'
import { CROC_CHOMP_MS, CROC_SHAKE_MS } from '../logic/crocMove'
import {
  FROG_CHEER_MS,
  FROG_HOP_MS,
  FROG_RETURN_MS,
  FROG_SPLASH_MS,
} from '../logic/frogMove'
import { GRID_CHEER_MS, GRID_SHAKE_MS } from '../logic/gridMove'
import {
  isCorrect,
  makeRound,
  normalizeRange,
  practiceInputMaxLen,
  problemKey,
  RANGE_LIMIT,
  ROUND_SIZE,
  updateMissedKeys,
  type Mode,
} from '../logic/makeProblem'
import { playKindOf, type PlayKind } from '../logic/playKind'
import { SEESAW_CELEBRATE_MS, SEESAW_HOLD_MS, SEESAW_LEVEL_MS } from '../logic/seesawMove'
import { SHOP_CHEER_MS, SHOP_HOLD_MS } from '../logic/shopMove'
import { createSoundPlayer, type SoundPlayer } from '../logic/soundEffects'
import { speakChinese, wrapBrowserSynth, type SpeakSynth } from '../logic/speakTask'
import { SQUIRREL_CHEER_MS, SQUIRREL_SHAKE_MS } from '../logic/squirrelMove'
import {
  DEFAULT_STICKER_ID,
  LEGACY_STICKER_EMOJIS,
  dealSticker,
  emptyStickerBag,
  incrementStickerCount,
  parseStickerBag,
  resolveStickerCounts,
  resolveUnlockedStickers,
  type StickerId,
} from '../logic/stickerPool'
import { TENBOX_CHEER_MS, TENBOX_SHAKE_MS } from '../logic/tenboxMove'
import { TRAIN_DEPART_MS, TRAIN_HOLD_MS } from '../logic/trainMove'
import {
  browserStorage,
  DEFAULT_SAVE,
  loadSave,
  resetSave,
  writeSave,
  type SaveData,
  type StorageLike,
} from '../storage/appStorage'
import { createAdvancedModes } from './modes/advancedModes'
import { createClassicModes } from './modes/classicModes'
import { dispatchSessionKeydown } from './sessionKeyboard'
import type { RecordRoundLearningInput, SessionContext } from './sessionShared'
import {
  buildPlaySnapshot,
  hasBusyProgress,
  hasRoundProgress,
  isEditableTarget,
  statsOnly,
  totalCompletedRounds,
  type AppState,
  type View,
} from './sessionSnapshot'

export type { AppState, View }
export { hasBusyProgress, hasRoundProgress, isEditableTarget }
export const STICKERS = LEGACY_STICKER_EMOJIS
export {
  DEFAULT_STICKER_ID,
  SEESAW_CELEBRATE_MS,
  SEESAW_HOLD_MS,
  SEESAW_LEVEL_MS,
  BOWL_BOUNCE_MS,
  BOWL_COVER_MS,
  BOWL_CELEBRATE_MS,
  BOWL_SHAKE_MS,
  FROG_CHEER_MS,
  FROG_HOP_MS,
  FROG_RETURN_MS,
  FROG_SPLASH_MS,
  TRAIN_DEPART_MS,
  TRAIN_HOLD_MS,
  CROC_CHOMP_MS,
  CROC_SHAKE_MS,
  SQUIRREL_CHEER_MS,
  SQUIRREL_SHAKE_MS,
  TENBOX_CHEER_MS,
  TENBOX_SHAKE_MS,
  CLOCK_RING_MS,
  CLOCK_SHAKE_MS,
  SHOP_CHEER_MS,
  SHOP_HOLD_MS,
  GRID_CHEER_MS,
  GRID_SHAKE_MS,
}

const MODE_INDEPENDENT_VIEWS = new Set<View>([
  'seesaw',
  'seesawComplete',
  'frog',
  'frogComplete',
  'train',
  'trainComplete',
  'clock',
  'clockComplete',
  'digital',
  'digitalComplete',
  'shop',
  'shopComplete',
  'grid',
  'gridComplete',
])

const NON_PRACTICE_VIEWS = new Set<View>([
  ...MODE_INDEPENDENT_VIEWS,
  'bowl',
  'bowlComplete',
  'croc',
  'crocComplete',
  'squirrel',
  'squirrelComplete',
  'tenbox',
  'tenboxComplete',
])

export function createAppSession(
  options: {
    storage?: StorageLike
    rng?: () => number
    delay?: (fn: () => void, ms: number) => number
    cancelDelay?: (id: number) => void
    reducedMotion?: () => boolean
    synth?: SpeakSynth | null
    sound?: SoundPlayer
    now?: () => number
  } = {},
) {
  const storage = options.storage ?? browserStorage()
  const rng = options.rng ?? Math.random
  const delay = options.delay ?? ((fn, ms) => window.setTimeout(fn, ms))
  const cancelDelay = options.cancelDelay ?? ((id) => window.clearTimeout(id))
  const now = options.now ?? Date.now
  const systemReducedMotion =
    options.reducedMotion ??
    (() =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  // 家长「柔和动画」与系统「减少动态效果」任一开启，都跳过 JS 动效等待
  const reducedMotion = () => state.stats.calmMotion === true || systemReducedMotion()
  const loaded = loadSave(storage)
  const initialDaily = readDaily(storage, localDateKey(now()))
  let learning = readLearning(storage, now())
  let hydrated = false

  const synthOf = () =>
    options.synth !== undefined
      ? options.synth
      : wrapBrowserSynth(typeof window !== 'undefined' ? window.speechSynthesis : null)

  const state = reactive<AppState>({
    view: 'practice',
    albumOpen: false,
    mode: loaded.data.mode,
    clockFilter: 'mix',
    shopFilter: 'mix',
    problems: [],
    index: 0,
    input: '',
    showHint: false,
    locked: false,
    settled: false,
    wrongOnce: [],
    hintOnce: [],
    firstTryThisRound: 0,
    hintThisRound: 0,
    stats: statsOnly(loaded.data),
    writable: loaded.writable,
    storageMessage: loaded.message,
    feedback: '',
    resetConfirming: false,
    settingsOpenedMode: null,
    settingsOpenedView: null,
    stickerEmoji: STICKERS[0],
    stickerId: '',
    seesawSticker: '',
    bowlSticker: '',
    frogSticker: '',
    trainSticker: '',
    crocSticker: '',
    squirrelSticker: '',
    tenboxSticker: '',
    clockSticker: '',
    digitalSticker: '',
    shopSticker: '',
    gridSticker: '',
    stickerBag: parseStickerBag(loaded.data.stickerBag, loaded.data.stickerBagNext),
    todayRounds: initialDaily.rounds,
    restUnlocked: initialDaily.unlocked,
    restPrompt: false,
    learningReport: buildLearningReport(learning, now(), {
      practiceMissedCount: loaded.data.missedKeys?.length ?? 0,
      adaptiveEnabled: loaded.data.adaptiveEnabled !== false,
    }),
    seesaw: null,
    bowl: null,
    frog: null,
    train: null,
    croc: null,
    squirrel: null,
    tenbox: null,
    clock: null,
    digital: null,
    shop: null,
    grid: null,
  })

  const sound =
    options.sound ?? createSoundPlayer(() => state.stats.soundEnabled !== false)

  function cancelSpeech() {
    synthOf()?.cancel()
  }

  function sayChinese(text: string) {
    if (state.stats.soundEnabled === false) return
    speakChinese({
      text,
      synth: synthOf(),
    })
  }

  function refreshLearningReport() {
    state.learningReport = buildLearningReport(learning, now(), {
      practiceMissedCount: state.stats.missedKeys?.length ?? 0,
      adaptiveEnabled: state.stats.adaptiveEnabled !== false,
    })
  }

  function missedFor(kind: PlayKind): readonly string[] {
    if (kind === 'practice') return state.stats.missedKeys ?? []
    return learningMissedFor(learning, kind)
  }

  function difficultyFor(kind: PlayKind) {
    return learningDifficultyFor(learning, kind, state.stats.adaptiveEnabled !== false)
  }

  function recordLearning<T>(input: RecordRoundLearningInput<T>) {
    const mistakeTags: string[] = []
    for (let i = 0; i < input.problems.length; i += 1) {
      if (input.wrongOnce[i] && input.problems[i] !== undefined) {
        mistakeTags.push(input.mistakeTagOf(input.problems[i]!))
      }
    }
    const nextMissed =
      input.updateMissedInStore === false
        ? undefined
        : updateKeyPool(
            learningMissedFor(learning, input.kind),
            input.problems,
            input.wrongOnce,
            input.keyOf,
            input.isValidKey,
          )
    learning = recordLearningRound(learning, {
      kind: input.kind,
      nowMs: now(),
      questions: input.problems.length,
      firstTry: input.firstTry,
      wrongOnce: input.wrongOnce,
      mistakeTags,
      nextMissed,
      adaptiveEnabled: state.stats.adaptiveEnabled !== false,
    })
    writeLearning(storage, learning)
    refreshLearningReport()
  }

  function makePracticeRound(mode: Mode = state.mode) {
    return makeRound(
      mode,
      ROUND_SIZE,
      rng,
      normalizeRange(state.stats.rangeMax),
      true,
      state.stats.missedKeys ?? [],
      difficultyFor('practice'),
    )
  }

  function persistAll(nextStats?: SaveData): boolean {
    if (!hydrated) return false
    if (!state.writable) {
      if (!state.storageMessage) {
        state.storageMessage = '存档不可写入，未保存。'
      }
      return false
    }
    const base = nextStats ?? state.stats
    const next: SaveData = {
      ...statsOnly(base),
      mode: state.mode,
      stickerBag: state.stickerBag.order,
      stickerBagNext: state.stickerBag.next,
      play: buildPlaySnapshot(state, () => makePracticeRound(state.mode), rng),
    }
    const result = writeSave(storage, next)
    if (!result.ok) {
      state.storageMessage = result.message
      return false
    }
    state.stats = next
    state.storageMessage = ''
    return true
  }

  function applyPractice(practice: NonNullable<SaveData['play']>['practice']) {
    state.mode = practice.mode
    state.problems = practice.problems
    state.index = practice.index
    state.input = practice.input
    state.showHint = practice.showHint
    state.locked = practice.settled
    state.settled = practice.settled
    state.wrongOnce = practice.wrongOnce.slice()
    state.hintOnce = practice.hintOnce.slice()
    state.firstTryThisRound = practice.firstTryThisRound
    state.hintThisRound = practice.hintThisRound
    state.feedback = practice.feedback
    state.stickerEmoji = practice.stickerEmoji
    state.stickerId = practice.stickerId ?? ''
  }

  function startRound(mode: Mode = state.mode) {
    state.mode = mode
    state.problems = makePracticeRound(mode)
    state.index = 0
    state.input = ''
    state.showHint = false
    state.locked = false
    state.settled = false
    state.wrongOnce = Array.from({ length: ROUND_SIZE }, () => false)
    state.hintOnce = Array.from({ length: ROUND_SIZE }, () => false)
    state.firstTryThisRound = 0
    state.hintThisRound = 0
    state.feedback = ''
    state.stickerId = ''
    state.view = 'practice'
    persistAll()
  }

  function currentUnlocked(extraId?: StickerId): StickerId[] {
    return resolveUnlockedStickers({
      saved: state.stats.unlockedStickers,
      bag: state.stickerBag,
      totalCompletedRounds: totalCompletedRounds(state.stats),
      activeIds: [
        extraId,
        state.stickerId || undefined,
        state.seesawSticker || undefined,
        state.bowlSticker || undefined,
        state.frogSticker || undefined,
        state.trainSticker || undefined,
        state.crocSticker || undefined,
        state.squirrelSticker || undefined,
        state.tenboxSticker || undefined,
        state.clockSticker || undefined,
        state.digitalSticker || undefined,
        state.shopSticker || undefined,
        state.gridSticker || undefined,
      ],
    })
  }

  function awardSticker() {
    const prevUnlocked = currentUnlocked()
    const dealt = dealSticker(state.stickerBag, rng)
    state.stickerBag = dealt.bag
    const unlocked = currentUnlocked(dealt.id)
    const baseCounts = resolveStickerCounts({
      saved: state.stats.stickerCounts,
      unlocked: prevUnlocked,
    })
    const stickerCounts = incrementStickerCount(baseCounts, dealt.id)
    sound.play('complete')
    countDailyRound()
    return { id: dealt.id, unlocked, stickerCounts }
  }

  function syncDaily() {
    const daily = readDaily(storage, localDateKey(now()))
    state.todayRounds = daily.rounds
    state.restUnlocked = daily.unlocked
    return daily
  }

  // 每完成一轮（任一玩法都会发贴纸）计入今日轮数，达到家长设定时温和提醒休息
  function countDailyRound() {
    const daily = syncDaily()
    const next = { ...daily, rounds: daily.rounds + 1 }
    writeDaily(storage, next)
    state.todayRounds = next.rounds
    if (!shouldRemindRest(next, state.stats.dailyLimit)) return
    state.restPrompt = true
    delay(() => {
      if (state.restPrompt) sayChinese(restMessage(state.todayRounds))
    }, 900)
  }

  function dismissRest() {
    if (!state.restPrompt) return
    state.restPrompt = false
    cancelSpeech()
    sound.play('tap')
  }

  function unlockRest() {
    const daily = syncDaily()
    writeDaily(storage, { ...daily, unlocked: true })
    state.restUnlocked = true
    state.restPrompt = false
    cancelSpeech()
    sound.play('tap')
  }

  function setDailyLimit(limit: DailyLimit | null) {
    persistAll({
      ...state.stats,
      dailyLimit: isDailyLimit(limit) ? limit : undefined,
    })
    sound.play('tap')
  }

  function setCalmMotion(calm: boolean) {
    persistAll({
      ...state.stats,
      calmMotion: calm ? true : undefined,
    })
    sound.play('tap')
  }

  function setAdaptiveEnabled(enabled: boolean) {
    persistAll({
      ...state.stats,
      adaptiveEnabled: enabled ? undefined : false,
    })
    refreshLearningReport()
    sound.play('tap')
  }

  function finishRound() {
    if (state.settled) return
    state.settled = true
    state.locked = true
    state.showHint = false
    state.input = ''
    state.feedback = ''
    const { id, unlocked, stickerCounts } = awardSticker()
    state.stickerId = id
    state.view = 'complete'
    const missedKeys = updateMissedKeys(state.stats.missedKeys ?? [], state.problems, state.wrongOnce)
    const ok = persistAll({
      ...state.stats,
      mode: state.mode,
      roundsCompleted: state.stats.roundsCompleted + 1,
      firstTryCorrect: state.stats.firstTryCorrect + state.firstTryThisRound,
      hintUsed: state.stats.hintUsed + state.hintThisRound,
      stickerCount: state.stats.stickerCount + 1,
      unlockedStickers: unlocked,
      stickerCounts,
      missedKeys,
    })
    if (ok) {
      recordLearning({
        kind: 'practice',
        problems: state.problems,
        wrongOnce: state.wrongOnce,
        firstTry: state.firstTryThisRound,
        keyOf: problemKey,
        mistakeTagOf: mistakeTagForMath,
        updateMissedInStore: false,
      })
    }
  }

  const ctx: SessionContext = {
    state,
    rng,
    delay,
    cancelDelay,
    reducedMotion,
    sound,
    sayChinese,
    cancelSpeech,
    persistAll,
    awardSticker,
    missedFor,
    difficultyFor,
    recordLearning,
    flushAllMoves: () => {
      cancelSpeech()
      classic.flushAll()
      advanced.flushAll()
    },
  }

  const classic = createClassicModes(ctx)
  const advanced = createAdvancedModes(ctx)

  // Hydrate saved snapshot
  if (loaded.data.play) {
    applyPractice(loaded.data.play.practice)
    state.seesaw = loaded.data.play.seesaw
    state.bowl = loaded.data.play.bowl
    state.frog = loaded.data.play.frog
    state.train = loaded.data.play.train ?? null
    state.croc = loaded.data.play.croc ?? null
    state.squirrel = loaded.data.play.squirrel ?? null
    state.tenbox = loaded.data.play.tenbox ?? null
    state.clock = loaded.data.play.clock ?? null
    state.digital = loaded.data.play.digital ?? null
    state.shop = loaded.data.play.shop ?? null
    state.grid = loaded.data.play.grid ?? null
    state.seesawSticker = loaded.data.play.seesawSticker ?? ''
    state.bowlSticker = loaded.data.play.bowlSticker ?? ''
    state.frogSticker = loaded.data.play.frogSticker ?? ''
    state.trainSticker = loaded.data.play.trainSticker ?? ''
    state.crocSticker = loaded.data.play.crocSticker ?? ''
    state.squirrelSticker = loaded.data.play.squirrelSticker ?? ''
    state.tenboxSticker = loaded.data.play.tenboxSticker ?? ''
    state.clockSticker = loaded.data.play.clockSticker ?? ''
    state.digitalSticker = loaded.data.play.digitalSticker ?? ''
    state.shopSticker = loaded.data.play.shopSticker ?? ''
    state.gridSticker = loaded.data.play.gridSticker ?? ''
    state.view = loaded.data.play.view
  } else {
    startRound(state.mode)
  }
  hydrated = true
  classic.settlePending()
  advanced.settlePending()

  // --- Practice actions ---
  function tapDigit(digit: string) {
    if (state.view !== 'practice' || state.locked || state.settled) return
    if (!/^\d$/.test(digit)) return
    if (state.input.length >= practiceInputMaxLen(RANGE_LIMIT)) return
    state.feedback = ''
    state.input += digit
    sound.play('tap')
    persistAll()
  }

  function tapDelete() {
    if (state.view !== 'practice' || state.locked || state.settled) return
    state.feedback = ''
    state.input = state.input.slice(0, -1)
    sound.play('tap')
    persistAll()
  }

  function tapConfirm() {
    if (state.view !== 'practice' || state.locked || state.settled) return
    if (state.input === '') return
    state.locked = true
    const problem = state.problems[state.index]
    if (!problem || !isCorrect(problem, state.input)) {
      state.wrongOnce[state.index] = true
      state.input = ''
      state.feedback = 'wrong'
      state.locked = false
      sound.play('wrong')
      persistAll()
      return
    }
    if (!state.wrongOnce[state.index]) {
      state.firstTryThisRound += 1
    }
    state.input = ''
    state.showHint = false
    state.feedback = ''
    if (state.index >= state.problems.length - 1) {
      finishRound()
      return
    }
    sound.play('correct')
    state.index += 1
    state.locked = false
    persistAll()
  }

  function toggleHint() {
    if (state.view !== 'practice' || state.settled) return
    const next = !state.showHint
    state.showHint = next
    if (next && !state.hintOnce[state.index]) {
      state.hintOnce[state.index] = true
      state.hintThisRound += 1
    }
    sound.play('tap')
    persistAll()
  }

  // --- Album / Sound / Settings ---
  function openAlbum() {
    state.albumOpen = true
    sound.play('tap')
  }

  function closeAlbum() {
    state.albumOpen = false
  }

  function setSoundEnabled(enabled: boolean) {
    if (!enabled) cancelSpeech()
    persistAll({
      ...state.stats,
      soundEnabled: enabled ? undefined : false,
    })
    if (enabled) sound.play('tap')
  }

  function playAlbumTap(name?: string) {
    sound.play('tap')
    if (name) sayChinese(name)
  }

  function openSettings() {
    state.albumOpen = false
    ctx.flushAllMoves()
    if (state.view !== 'settings') {
      state.settingsOpenedView = state.view
    }
    state.settingsOpenedMode = state.mode
    state.resetConfirming = false
    state.restPrompt = false
    syncDaily()
    refreshLearningReport()
    state.view = 'settings'
    persistAll()
  }

  function closeSettings() {
    const openedMode = state.settingsOpenedMode
    const openedView = state.settingsOpenedView
    state.settingsOpenedMode = null
    state.settingsOpenedView = null
    state.resetConfirming = false
    if (openedMode != null && openedMode !== state.mode) {
      classic.resetOnModeChange()
      advanced.resetOnModeChange()
      startRound(state.mode)
      if (openedView && MODE_INDEPENDENT_VIEWS.has(openedView)) {
        state.view = openedView
        persistAll()
        return
      }
      if (openedView === 'bowl' || openedView === 'bowlComplete') {
        state.view = 'bowl'
        persistAll()
        if (state.bowl) classic.startLiveBowlIntro(state.bowl)
        return
      }
      if (openedView === 'croc' || openedView === 'crocComplete') {
        state.view = 'croc'
        persistAll()
        return
      }
      if (openedView === 'squirrel' || openedView === 'squirrelComplete') {
        state.view = 'squirrel'
        persistAll()
        return
      }
      if (openedView === 'tenbox' || openedView === 'tenboxComplete') {
        state.view = 'tenbox'
        persistAll()
        return
      }
      return
    }
    if (openedView && NON_PRACTICE_VIEWS.has(openedView)) {
      state.view = openedView
      persistAll()
      return
    }
    state.view = state.settled ? 'complete' : 'practice'
    persistAll()
  }

  function setMode(mode: Mode) {
    if (mode === state.mode) return
    state.mode = mode
    persistAll()
  }

  function setRangeMax(raw: unknown) {
    persistAll({ ...state.stats, rangeMax: normalizeRange(raw) })
  }

  function applyPracticeRange(raw: unknown) {
    const next = normalizeRange(raw)
    const prev = state.stats.rangeMax
    setRangeMax(next)
    if (next !== prev && !hasRoundProgress(state) && !state.settled) {
      startRound(state.mode)
    }
  }

  function restartPracticeRound(raw?: unknown) {
    if (raw !== undefined) {
      setRangeMax(raw)
    }
    startRound(state.mode)
  }

  function applyPracticeMode(mode: Mode) {
    if (mode === state.mode) return
    state.mode = mode
    sound.play('tap')
    if (!hasRoundProgress(state) && !state.settled) {
      startRound(mode)
      return
    }
    persistAll()
  }

  function anotherRound() {
    if (!state.settled || state.view !== 'complete') return
    state.albumOpen = false
    startRound(state.mode)
  }

  function openPractice() {
    state.albumOpen = false
    ctx.flushAllMoves()
    state.view = state.settled ? 'complete' : 'practice'
    persistAll()
  }

  const playOpeners: Record<PlayKind, () => void> = {
    practice: openPractice,
    seesaw: classic.openSeesaw,
    bowl: classic.openBowl,
    frog: classic.openFrog,
    train: classic.openTrain,
    croc: classic.openCroc,
    squirrel: advanced.openSquirrel,
    tenbox: advanced.openTenbox,
    clock: advanced.openClock,
    digital: advanced.openDigital,
    shop: advanced.openShop,
    grid: advanced.openGrid,
  }

  function switchPlay(kind: PlayKind) {
    if (playKindOf(state.view) === kind) return
    playOpeners[kind]()
  }

  function requestReset() {
    state.resetConfirming = true
  }

  function cancelReset() {
    state.resetConfirming = false
  }

  function confirmReset() {
    const result = resetSave(storage)
    if (!result.ok) {
      state.storageMessage = result.message
      state.resetConfirming = false
      return
    }
    clearAcked(storage)
    clearDaily(storage)
    clearLearning(storage)
    learning = emptyLearning()
    state.todayRounds = 0
    state.restUnlocked = false
    state.restPrompt = false
    classic.clearAllTimers()
    advanced.clearAllTimers()
    state.writable = true
    state.storageMessage = ''
    state.stats = { ...DEFAULT_SAVE }
    refreshLearningReport()
    state.clockFilter = 'mix'
    state.shopFilter = 'mix'
    state.resetConfirming = false
    state.albumOpen = false
    state.stickerBag = emptyStickerBag()
    state.stickerId = ''
    state.seesawSticker = ''
    state.bowlSticker = ''
    state.frogSticker = ''
    state.trainSticker = ''
    state.crocSticker = ''
    state.squirrelSticker = ''
    state.tenboxSticker = ''
    state.clockSticker = ''
    state.digitalSticker = ''
    state.shopSticker = ''
    state.gridSticker = ''
    state.stickerEmoji = STICKERS[0]
    state.seesaw = null
    state.bowl = null
    state.frog = null
    state.train = null
    state.croc = null
    state.squirrel = null
    state.tenbox = null
    state.clock = null
    state.digital = null
    state.shop = null
    state.grid = null
    cancelSpeech()
    startRound(DEFAULT_SAVE.mode)
  }

  function handleKeydown(event: KeyboardEvent) {
    if (state.restPrompt) {
      if (event.key === 'Escape') {
        event.preventDefault()
        dismissRest()
      }
      return
    }
    dispatchSessionKeydown(event, state, {
      closeAlbum,
      closeSettings,
      tapDigit,
      tapDelete,
      tapConfirm,
      seesawTapDigit: classic.seesawTapDigit,
      seesawTapDelete: classic.seesawTapDelete,
      seesawTapConfirm: classic.seesawTapConfirm,
      bowlTapDigit: classic.bowlTapDigit,
      bowlTapDelete: classic.bowlTapDelete,
      bowlTapConfirm: classic.bowlTapConfirm,
      frogPick: classic.frogPick,
      frogJump: classic.frogJump,
      trainTapCar: classic.trainTapCar,
      trainUndo: classic.trainUndo,
      trainConfirm: classic.trainConfirm,
      crocChoose: classic.crocChoose,
      squirrelTapDigit: advanced.squirrelTapDigit,
      squirrelTapDelete: advanced.squirrelTapDelete,
      squirrelTapConfirm: advanced.squirrelTapConfirm,
      tenboxTapDigit: advanced.tenboxTapDigit,
      tenboxTapDelete: advanced.tenboxTapDelete,
      tenboxTapConfirm: advanced.tenboxTapConfirm,
      clockChoose: advanced.clockChoose,
      digitalChoose: advanced.digitalChoose,
      shopAddCoin: advanced.shopAddCoin,
      shopUndoCoin: advanced.shopUndoCoin,
      shopConfirm: advanced.shopConfirm,
      gridTapDigit: advanced.gridTapDigit,
      gridTapDelete: advanced.gridTapDelete,
      gridTapConfirm: advanced.gridTapConfirm,
      anotherRound,
      anotherSeesaw: classic.anotherSeesaw,
      anotherBowl: classic.anotherBowl,
      anotherFrog: classic.anotherFrog,
      anotherTrain: classic.anotherTrain,
      anotherCroc: classic.anotherCroc,
      anotherSquirrel: advanced.anotherSquirrel,
      anotherTenbox: advanced.anotherTenbox,
      anotherClock: advanced.anotherClock,
      anotherDigital: advanced.anotherDigital,
      anotherShop: advanced.anotherShop,
      anotherGrid: advanced.anotherGrid,
    })
  }

  function dispose() {
    classic.clearAllTimers()
    advanced.clearAllTimers()
    cancelSpeech()
  }

  return {
    state,
    unlockedStickers: () => currentUnlocked(),
    openAlbum,
    closeAlbum,
    playAlbumTap,
    setSoundEnabled,
    setCalmMotion,
    setAdaptiveEnabled,
    setDailyLimit,
    dismissRest,
    unlockRest,
    tapDigit,
    tapDelete,
    tapConfirm,
    toggleHint,
    openSettings,
    closeSettings,
    setMode,
    setRangeMax,
    applyPracticeRange,
    applyPracticeMode,
    applyTenboxMode: advanced.applyTenboxMode,
    applySquirrelMode: advanced.applySquirrelMode,
    applyClockFilter: advanced.applyClockFilter,
    applyShopFilter: advanced.applyShopFilter,
    restartPracticeRound,
    anotherRound,
    openPractice,
    switchPlay,
    requestReset,
    cancelReset,
    confirmReset,
    handleKeydown,
    cancelSpeech,
    dispose,
    openSeesaw: classic.openSeesaw,
    anotherSeesaw: classic.anotherSeesaw,
    seesawTapDigit: classic.seesawTapDigit,
    seesawTapDelete: classic.seesawTapDelete,
    seesawTapConfirm: classic.seesawTapConfirm,
    seesawHelp: classic.seesawHelp,
    flushSeesawMove: classic.flushSeesawMove,
    openBowl: classic.openBowl,
    anotherBowl: classic.anotherBowl,
    bowlTapDigit: classic.bowlTapDigit,
    bowlTapDelete: classic.bowlTapDelete,
    bowlTapConfirm: classic.bowlTapConfirm,
    bowlHelp: classic.bowlHelp,
    flushBowlMove: classic.flushBowlMove,
    openFrog: classic.openFrog,
    anotherFrog: classic.anotherFrog,
    frogPick: classic.frogPick,
    frogJump: classic.frogJump,
    flushFrogMove: classic.flushFrogMove,
    openTrain: classic.openTrain,
    anotherTrain: classic.anotherTrain,
    trainTapCar: classic.trainTapCar,
    trainUndo: classic.trainUndo,
    trainHelp: classic.trainHelp,
    trainConfirm: classic.trainConfirm,
    flushTrainMove: classic.flushTrainMove,
    openCroc: classic.openCroc,
    anotherCroc: classic.anotherCroc,
    crocChoose: classic.crocChoose,
    crocToggleHint: classic.crocToggleHint,
    flushCrocMove: classic.flushCrocMove,
    openSquirrel: advanced.openSquirrel,
    anotherSquirrel: advanced.anotherSquirrel,
    squirrelTapDigit: advanced.squirrelTapDigit,
    squirrelTapDelete: advanced.squirrelTapDelete,
    squirrelTapConfirm: advanced.squirrelTapConfirm,
    squirrelToggleHint: advanced.squirrelToggleHint,
    squirrelSpeak: advanced.squirrelSpeak,
    flushSquirrelMove: advanced.flushSquirrelMove,
    openTenbox: advanced.openTenbox,
    anotherTenbox: advanced.anotherTenbox,
    tenboxTapDigit: advanced.tenboxTapDigit,
    tenboxTapDelete: advanced.tenboxTapDelete,
    tenboxTapConfirm: advanced.tenboxTapConfirm,
    tenboxToggleHint: advanced.tenboxToggleHint,
    flushTenboxMove: advanced.flushTenboxMove,
    openClock: advanced.openClock,
    anotherClock: advanced.anotherClock,
    clockChoose: advanced.clockChoose,
    clockToggleHint: advanced.clockToggleHint,
    clockSpeak: advanced.clockSpeak,
    flushClockMove: advanced.flushClockMove,
    openDigital: advanced.openDigital,
    anotherDigital: advanced.anotherDigital,
    digitalChoose: advanced.digitalChoose,
    digitalToggleHint: advanced.digitalToggleHint,
    flushDigitalMove: advanced.flushDigitalMove,
    openShop: advanced.openShop,
    anotherShop: advanced.anotherShop,
    shopAddCoin: advanced.shopAddCoin,
    shopRemoveCoinAt: advanced.shopRemoveCoinAt,
    shopUndoCoin: advanced.shopUndoCoin,
    shopClearTray: advanced.shopClearTray,
    shopToggleHint: advanced.shopToggleHint,
    shopSpeak: advanced.shopSpeak,
    shopConfirm: advanced.shopConfirm,
    flushShopMove: advanced.flushShopMove,
    openGrid: advanced.openGrid,
    anotherGrid: advanced.anotherGrid,
    gridTapDigit: advanced.gridTapDigit,
    gridTapDelete: advanced.gridTapDelete,
    gridTapConfirm: advanced.gridTapConfirm,
    gridToggleHint: advanced.gridToggleHint,
    gridSpeak: advanced.gridSpeak,
    flushGridMove: advanced.flushGridMove,
  }
}

export type AppSession = ReturnType<typeof createAppSession>
