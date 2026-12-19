import { reactive } from 'vue'
import { clearAcked } from '../logic/appVersion'
import {
  arriveBowlNext,
  beginBowlIntro,
  BOWL_BOUNCE_MS,
  BOWL_CELEBRATE_MS,
  BOWL_COVER_MS,
  BOWL_SHAKE_MS,
  confirmBowl,
  coverBowlIntro,
  createBowlPlay,
  finishBowlIntro,
  restoreBowl,
  tapBowlDelete,
  tapBowlDigit,
  tapBowlHelp,
  type BowlPlay,
} from '../logic/bowlMove'
import { bowlTotal } from '../logic/bowlProblem'
import {
  arriveCrocNext,
  chooseCrocSign,
  createCrocPlay,
  CROC_CHOMP_MS,
  CROC_SHAKE_MS,
  restoreCroc,
  toggleCrocHint,
  type CrocPlay,
} from '../logic/crocMove'
import { makeCrocRound, type CrocSign } from '../logic/crocProblem'
import { makeFrogRound } from '../logic/frogProblem'
import {
  advanceHop,
  arriveFrogNext,
  beginFrogCheer,
  beginFrogReturn,
  beginFrogSplash,
  confirmFrog,
  createFrogPlay,
  FROG_CHEER_MS,
  FROG_HOP_MS,
  FROG_RETURN_MS,
  FROG_SPLASH_MS,
  restoreFrog,
  selectFrogPad,
  type FrogPlay,
} from '../logic/frogMove'
import {
  isCorrect,
  makeNoZeroRound,
  makeRound,
  normalizeRange,
  practiceInputMaxLen,
  RANGE_LIMIT,
  ROUND_SIZE,
  updateMissedKeys,
  type Mode,
} from '../logic/makeProblem'
import { playKindOf, type PlayKind } from '../logic/playKind'
import {
  arriveSeesawNext,
  beginSeesawCheer,
  confirmSeesaw,
  createSeesawPlay,
  restoreSeesaw,
  SEESAW_CELEBRATE_MS,
  SEESAW_HOLD_MS,
  SEESAW_LEVEL_MS,
  tapSeesawDelete,
  tapSeesawDigit,
  tapSeesawHelp,
  type SeesawPlay,
} from '../logic/seesawMove'
import { seesawTarget } from '../logic/seesawProblem'
import { createSoundPlayer, type SoundPlayer } from '../logic/soundEffects'
import {
  arriveSquirrelNext,
  confirmSquirrel,
  createSquirrelPlay,
  currentSquirrelProblem,
  restoreSquirrel,
  SQUIRREL_CHEER_MS,
  SQUIRREL_SHAKE_MS,
  tapSquirrelDelete,
  tapSquirrelDigit,
  toggleSquirrelHint,
  type SquirrelPlay,
} from '../logic/squirrelMove'
import { makeSquirrelRound } from '../logic/squirrelProblem'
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
import { speakChinese, wrapBrowserSynth, zhCount, type SpeakSynth } from '../logic/speakTask'
import {
  arriveClockNext,
  chooseClockTime,
  CLOCK_RING_MS,
  CLOCK_SHAKE_MS,
  createClockPlay,
  currentClockProblem,
  restoreClock,
  toggleClockHint,
  type ClockPlay,
} from '../logic/clockMove'
import { formatClockChinese, makeClockRound, type ClockFilter } from '../logic/clockProblem'
import {
  arriveDigitalNext,
  chooseDigitalTime,
  createDigitalPlay,
  DIGITAL_BEEP_MS,
  DIGITAL_SHAKE_MS,
  restoreDigital,
  toggleDigitalHint,
  type DigitalPlay,
} from '../logic/digitalMove'
import { makeDigitalRound } from '../logic/digitalProblem'
import {
  arriveGridNext,
  confirmGrid,
  createGridPlay,
  currentGridProblem,
  GRID_CHEER_MS,
  GRID_SHAKE_MS,
  restoreGrid,
  tapGridDelete,
  tapGridDigit,
  toggleGridHint,
  type GridPlay,
} from '../logic/gridMove'
import { makeGridRound } from '../logic/gridProblem'
import {
  addShopCoin,
  arriveShopNext,
  clearShopTray,
  confirmShop,
  createShopPlay,
  currentShopProblem,
  removeShopCoinAt,
  restoreShop,
  SHOP_CHEER_MS,
  SHOP_HOLD_MS,
  toggleShopHint,
  undoShopCoin,
  type ShopPlay,
} from '../logic/shopMove'
import { makeShopRound, shopItemOf, type ShopCoin, type ShopFilter } from '../logic/shopProblem'
import {
  arriveTenboxNext,
  confirmTenbox,
  createTenboxPlay,
  restoreTenbox,
  tapTenboxDelete,
  tapTenboxDigit,
  TENBOX_CHEER_MS,
  TENBOX_SHAKE_MS,
  toggleTenboxHint,
  type TenboxPlay,
} from '../logic/tenboxMove'
import { makeTenboxRound } from '../logic/tenboxProblem'
import {
  arriveTrainNext,
  confirmTrain,
  createTrainPlay,
  currentTrainProblem,
  restoreTrain,
  tapTrainCar,
  tapTrainHelp,
  tapTrainUndo,
  TRAIN_DEPART_MS,
  TRAIN_HOLD_MS,
  type TrainPlay,
} from '../logic/trainMove'
import { makeTrainRound } from '../logic/trainProblem'
import {
  browserStorage,
  DEFAULT_SAVE,
  loadSave,
  resetSave,
  writeSave,
  type SaveData,
  type StorageLike,
} from '../storage/appStorage'
import { dispatchSessionKeydown } from './sessionKeyboard'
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

export function createAppSession(
  options: {
    storage?: StorageLike
    rng?: () => number
    delay?: (fn: () => void, ms: number) => number
    cancelDelay?: (id: number) => void
    reducedMotion?: () => boolean
    synth?: SpeakSynth | null
    sound?: SoundPlayer
  } = {},
) {
  const storage = options.storage ?? browserStorage()
  const rng = options.rng ?? Math.random
  const delay = options.delay ?? ((fn, ms) => window.setTimeout(fn, ms))
  const cancelDelay = options.cancelDelay ?? ((id) => window.clearTimeout(id))
  const reducedMotion =
    options.reducedMotion ??
    (() =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const loaded = loadSave(storage)
  let seesawTimer = 0
  let bowlTimer = 0
  let frogTimer = 0
  let trainTimer = 0
  let crocTimer = 0
  let squirrelTimer = 0
  let tenboxTimer = 0
  let clockTimer = 0
  let digitalTimer = 0
  let shopTimer = 0
  let gridTimer = 0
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

  function sayChinese(text: string) {
    if (state.stats.soundEnabled === false) return
    speakChinese({
      text,
      synth: synthOf(),
    })
  }
  function clearSeesawTimer() {
    if (seesawTimer) {
      cancelDelay(seesawTimer)
      seesawTimer = 0
    }
  }

  function clearBowlTimer() {
    if (bowlTimer) {
      cancelDelay(bowlTimer)
      bowlTimer = 0
    }
  }

  function clearFrogTimer() {
    if (frogTimer) {
      cancelDelay(frogTimer)
      frogTimer = 0
    }
  }

  function clearTrainTimer() {
    if (trainTimer) {
      cancelDelay(trainTimer)
      trainTimer = 0
    }
  }

  function clearCrocTimer() {
    if (crocTimer) {
      cancelDelay(crocTimer)
      crocTimer = 0
    }
  }

  function clearSquirrelTimer() {
    if (squirrelTimer) {
      cancelDelay(squirrelTimer)
      squirrelTimer = 0
    }
  }

  function clearTenboxTimer() {
    if (tenboxTimer) {
      cancelDelay(tenboxTimer)
      tenboxTimer = 0
    }
  }

  function clearClockTimer() {
    if (clockTimer) {
      cancelDelay(clockTimer)
      clockTimer = 0
    }
  }

  function clearDigitalTimer() {
    if (digitalTimer) {
      cancelDelay(digitalTimer)
      digitalTimer = 0
    }
  }

  function clearShopTimer() {
    if (shopTimer) {
      cancelDelay(shopTimer)
      shopTimer = 0
    }
  }

  function clearGridTimer() {
    if (gridTimer) {
      cancelDelay(gridTimer)
      gridTimer = 0
    }
  }

  function makePracticeRound(mode: Mode = state.mode) {
    return makeRound(
      mode,
      ROUND_SIZE,
      rng,
      normalizeRange(state.stats.rangeMax),
      true,
      state.stats.missedKeys ?? [],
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
    return { id: dealt.id, unlocked, stickerCounts }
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
    persistAll({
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
  }

  function finishSeesaw() {
    const play = state.seesaw
    if (!play || !play.settled || play.accounted) return
    play.accounted = true
    const { id, unlocked, stickerCounts } = awardSticker()
    state.seesawSticker = id
    state.view = 'seesawComplete'
    persistAll({
      ...state.stats,
      seesawRoundsCompleted: state.stats.seesawRoundsCompleted + 1,
      seesawFirstTryCorrect: state.stats.seesawFirstTryCorrect + play.firstTryThisRound,
      seesawHintCount: state.stats.seesawHintCount + play.hintThisRound,
      unlockedStickers: unlocked,
      stickerCounts,
    })
  }

  function flushSeesawMove() {
    const play = state.seesaw
    if (!play?.moving) {
      clearSeesawTimer()
      return
    }
    clearSeesawTimer()
    if (play.outcome === 'correct' || play.motion === 'level' || play.motion === 'cheer') {
      const next = arriveSeesawNext(play)
      if (next === 'done') finishSeesaw()
      else persistAll()
      return
    }
    restoreSeesaw(play)
    persistAll()
  }

  function startSeesaw() {
    clearSeesawTimer()
    state.seesaw = createSeesawPlay(makeNoZeroRound(state.mode, ROUND_SIZE, rng))
    state.seesawSticker = ''
    cancelSpeech()
    state.view = 'seesaw'
    persistAll()
  }

  function finishBowl() {
    const play = state.bowl
    if (!play || !play.settled || play.accounted) return
    play.accounted = true
    const { id, unlocked, stickerCounts } = awardSticker()
    state.bowlSticker = id
    state.view = 'bowlComplete'
    persistAll({
      ...state.stats,
      bowlRoundsCompleted: state.stats.bowlRoundsCompleted + 1,
      bowlFirstTryCorrect: state.stats.bowlFirstTryCorrect + play.firstTryThisRound,
      bowlHintCount: state.stats.bowlHintCount + play.hintThisRound,
      unlockedStickers: unlocked,
      stickerCounts,
    })
  }

  function runBowlCover() {
    const play = state.bowl
    if (play?.intro !== 'bounce') return
    coverBowlIntro(play)
    queueBowl(BOWL_COVER_MS, runBowlIntroDone)
  }

  function runBowlIntroDone() {
    const play = state.bowl
    if (!play?.intro) return
    finishBowlIntro(play)
    persistAll()
  }

  function startLiveBowlIntro(play: BowlPlay) {
    if (reducedMotion()) return
    if (!beginBowlIntro(play)) return
    queueBowl(BOWL_BOUNCE_MS, runBowlCover)
  }

  function flushBowlMove() {
    const play = state.bowl
    if (!play) {
      clearBowlTimer()
      return
    }
    if (play.intro) {
      finishBowlIntro(play)
      if (!play.moving) {
        clearBowlTimer()
        persistAll()
        return
      }
    }
    if (!play.moving) {
      clearBowlTimer()
      return
    }
    clearBowlTimer()
    if (play.outcome === 'correct' || play.motion === 'cheer') {
      const next = arriveBowlNext(play)
      if (next === 'done') finishBowl()
      else persistAll()
      return
    }
    restoreBowl(play)
    persistAll()
  }

  function startBowl() {
    clearBowlTimer()
    state.bowl = createBowlPlay(makeNoZeroRound(state.mode, ROUND_SIZE, rng))
    state.bowlSticker = ''
    cancelSpeech()
    state.view = 'bowl'
    persistAll()
    startLiveBowlIntro(state.bowl)
  }

  function finishFrog() {
    const play = state.frog
    if (!play || !play.settled || play.accounted) return
    play.accounted = true
    const { id, unlocked, stickerCounts } = awardSticker()
    state.frogSticker = id
    state.view = 'frogComplete'
    persistAll({
      ...state.stats,
      frogRoundsCompleted: state.stats.frogRoundsCompleted + 1,
      frogFirstTryCorrect: state.stats.frogFirstTryCorrect + play.firstTryThisRound,
      frogHintCount: state.stats.frogHintCount + play.hintThisRound,
      unlockedStickers: unlocked,
      stickerCounts,
    })
  }

  function flushFrogMove() {
    const play = state.frog
    if (!play?.moving) {
      clearFrogTimer()
      return
    }
    clearFrogTimer()
    if (play.outcome === 'correct' || play.motion === 'cheer') {
      const next = arriveFrogNext(play)
      if (next === 'done') finishFrog()
      else persistAll()
      return
    }
    restoreFrog(play)
    persistAll()
  }

  function startFrog() {
    clearFrogTimer()
    state.frog = createFrogPlay(makeFrogRound(state.mode, rng))
    state.frogSticker = ''
    cancelSpeech()
    state.view = 'frog'
    persistAll()
  }

  function finishTrain() {
    const play = state.train
    if (!play || !play.settled || play.accounted) return
    play.accounted = true
    const { id, unlocked, stickerCounts } = awardSticker()
    state.trainSticker = id
    state.view = 'trainComplete'
    persistAll({
      ...state.stats,
      trainRoundsCompleted: (state.stats.trainRoundsCompleted ?? 0) + 1,
      trainFirstTryCorrect: (state.stats.trainFirstTryCorrect ?? 0) + play.firstTryThisRound,
      trainHintCount: (state.stats.trainHintCount ?? 0) + play.hintThisRound,
      unlockedStickers: unlocked,
      stickerCounts,
    })
  }

  function flushTrainMove() {
    const play = state.train
    if (!play?.moving) {
      clearTrainTimer()
      return
    }
    clearTrainTimer()
    if (play.outcome === 'correct' || play.motion === 'depart') {
      const next = arriveTrainNext(play)
      if (next === 'done') finishTrain()
      else persistAll()
      return
    }
    restoreTrain(play)
    persistAll()
  }

  function startTrain() {
    clearTrainTimer()
    state.train = createTrainPlay(makeTrainRound(rng))
    state.trainSticker = ''
    cancelSpeech()
    state.view = 'train'
    persistAll()
  }

  function finishCroc() {
    const play = state.croc
    if (!play || !play.settled || play.accounted) return
    play.accounted = true
    const { id, unlocked, stickerCounts } = awardSticker()
    state.crocSticker = id
    state.view = 'crocComplete'
    persistAll({
      ...state.stats,
      crocRoundsCompleted: (state.stats.crocRoundsCompleted ?? 0) + 1,
      crocFirstTryCorrect: (state.stats.crocFirstTryCorrect ?? 0) + play.firstTryThisRound,
      crocHintCount: (state.stats.crocHintCount ?? 0) + play.hintThisRound,
      unlockedStickers: unlocked,
      stickerCounts,
    })
  }

  function flushCrocMove() {
    const play = state.croc
    if (!play?.moving) {
      clearCrocTimer()
      return
    }
    clearCrocTimer()
    if (play.outcome === 'correct' || play.motion === 'chomp') {
      const next = arriveCrocNext(play)
      if (next === 'done') finishCroc()
      else persistAll()
      return
    }
    restoreCroc(play)
    persistAll()
  }

  function startCroc() {
    clearCrocTimer()
    state.croc = createCrocPlay(makeCrocRound(state.mode, rng))
    state.crocSticker = ''
    cancelSpeech()
    state.view = 'croc'
    persistAll()
  }

  function finishSquirrel() {
    const play = state.squirrel
    if (!play || !play.settled || play.accounted) return
    play.accounted = true
    const { id, unlocked, stickerCounts } = awardSticker()
    state.squirrelSticker = id
    state.view = 'squirrelComplete'
    persistAll({
      ...state.stats,
      squirrelRoundsCompleted: (state.stats.squirrelRoundsCompleted ?? 0) + 1,
      squirrelFirstTryCorrect: (state.stats.squirrelFirstTryCorrect ?? 0) + play.firstTryThisRound,
      squirrelHintCount: (state.stats.squirrelHintCount ?? 0) + play.hintThisRound,
      unlockedStickers: unlocked,
      stickerCounts,
    })
  }

  function flushSquirrelMove() {
    const play = state.squirrel
    if (!play?.moving) {
      clearSquirrelTimer()
      return
    }
    clearSquirrelTimer()
    if (play.outcome === 'correct' || play.motion === 'cheer') {
      const next = arriveSquirrelNext(play)
      if (next === 'done') finishSquirrel()
      else persistAll()
      return
    }
    restoreSquirrel(play)
    persistAll()
  }

  function startSquirrel() {
    clearSquirrelTimer()
    state.squirrel = createSquirrelPlay(makeSquirrelRound(state.mode, rng))
    state.squirrelSticker = ''
    cancelSpeech()
    state.view = 'squirrel'
    persistAll()
  }

  function finishTenbox() {
    const play = state.tenbox
    if (!play || !play.settled || play.accounted) return
    play.accounted = true
    const { id, unlocked, stickerCounts } = awardSticker()
    state.tenboxSticker = id
    state.view = 'tenboxComplete'
    persistAll({
      ...state.stats,
      tenboxRoundsCompleted: (state.stats.tenboxRoundsCompleted ?? 0) + 1,
      tenboxFirstTryCorrect: (state.stats.tenboxFirstTryCorrect ?? 0) + play.firstTryThisRound,
      tenboxHintCount: (state.stats.tenboxHintCount ?? 0) + play.hintThisRound,
      unlockedStickers: unlocked,
      stickerCounts,
    })
  }

  function flushTenboxMove() {
    const play = state.tenbox
    if (!play?.moving) {
      clearTenboxTimer()
      return
    }
    clearTenboxTimer()
    if (play.outcome === 'correct' || play.motion === 'cheer') {
      const next = arriveTenboxNext(play)
      if (next === 'done') finishTenbox()
      else persistAll()
      return
    }
    restoreTenbox(play)
    persistAll()
  }

  function startTenbox() {
    clearTenboxTimer()
    state.tenbox = createTenboxPlay(makeTenboxRound(state.mode, rng))
    state.tenboxSticker = ''
    cancelSpeech()
    state.view = 'tenbox'
    persistAll()
  }

  function finishClock() {
    const play = state.clock
    if (!play || !play.settled || play.accounted) return
    play.accounted = true
    const { id, unlocked, stickerCounts } = awardSticker()
    state.clockSticker = id
    state.view = 'clockComplete'
    persistAll({
      ...state.stats,
      clockRoundsCompleted: (state.stats.clockRoundsCompleted ?? 0) + 1,
      clockFirstTryCorrect: (state.stats.clockFirstTryCorrect ?? 0) + play.firstTryThisRound,
      clockHintCount: (state.stats.clockHintCount ?? 0) + play.hintThisRound,
      unlockedStickers: unlocked,
      stickerCounts,
    })
  }

  function flushClockMove() {
    const play = state.clock
    if (!play?.moving) {
      clearClockTimer()
      return
    }
    clearClockTimer()
    if (play.outcome === 'correct' || play.motion === 'ring') {
      const next = arriveClockNext(play)
      if (next === 'done') finishClock()
      else persistAll()
      return
    }
    restoreClock(play)
    persistAll()
  }

  function startClock() {
    clearClockTimer()
    state.clock = createClockPlay(makeClockRound(rng, ROUND_SIZE, state.clockFilter))
    state.clockSticker = ''
    cancelSpeech()
    state.view = 'clock'
    persistAll()
  }

  function finishDigital() {
    const play = state.digital
    if (!play || !play.settled || play.accounted) return
    play.accounted = true
    const { id, unlocked, stickerCounts } = awardSticker()
    state.digitalSticker = id
    state.view = 'digitalComplete'
    persistAll({
      ...state.stats,
      digitalRoundsCompleted: (state.stats.digitalRoundsCompleted ?? 0) + 1,
      digitalFirstTryCorrect: (state.stats.digitalFirstTryCorrect ?? 0) + play.firstTryThisRound,
      digitalHintCount: (state.stats.digitalHintCount ?? 0) + play.hintThisRound,
      unlockedStickers: unlocked,
      stickerCounts,
    })
  }

  function flushDigitalMove() {
    const play = state.digital
    if (!play?.moving) {
      clearDigitalTimer()
      return
    }
    clearDigitalTimer()
    if (play.outcome === 'correct' || play.motion === 'beep') {
      const next = arriveDigitalNext(play)
      if (next === 'done') finishDigital()
      else persistAll()
      return
    }
    restoreDigital(play)
    persistAll()
  }

  function startDigital() {
    clearDigitalTimer()
    state.digital = createDigitalPlay(makeDigitalRound(rng))
    state.digitalSticker = ''
    cancelSpeech()
    state.view = 'digital'
    persistAll()
  }

  function finishShop() {
    const play = state.shop
    if (!play || !play.settled || play.accounted) return
    play.accounted = true
    const { id, unlocked, stickerCounts } = awardSticker()
    state.shopSticker = id
    state.view = 'shopComplete'
    persistAll({
      ...state.stats,
      shopRoundsCompleted: (state.stats.shopRoundsCompleted ?? 0) + 1,
      shopFirstTryCorrect: (state.stats.shopFirstTryCorrect ?? 0) + play.firstTryThisRound,
      shopHintCount: (state.stats.shopHintCount ?? 0) + play.hintThisRound,
      unlockedStickers: unlocked,
      stickerCounts,
    })
  }

  function flushShopMove() {
    const play = state.shop
    if (!play?.moving) {
      clearShopTimer()
      return
    }
    clearShopTimer()
    if (play.outcome === 'correct' || play.motion === 'cheer') {
      const next = arriveShopNext(play)
      if (next === 'done') finishShop()
      else persistAll()
      return
    }
    restoreShop(play)
    persistAll()
  }

  function startShop() {
    clearShopTimer()
    state.shop = createShopPlay(makeShopRound(rng, ROUND_SIZE, state.shopFilter))
    state.shopSticker = ''
    cancelSpeech()
    state.view = 'shop'
    persistAll()
  }

  function finishGrid() {
    const play = state.grid
    if (!play || !play.settled || play.accounted) return
    play.accounted = true
    const { id, unlocked, stickerCounts } = awardSticker()
    state.gridSticker = id
    state.view = 'gridComplete'
    persistAll({
      ...state.stats,
      gridRoundsCompleted: (state.stats.gridRoundsCompleted ?? 0) + 1,
      gridFirstTryCorrect: (state.stats.gridFirstTryCorrect ?? 0) + play.firstTryThisRound,
      gridHintCount: (state.stats.gridHintCount ?? 0) + play.hintThisRound,
      unlockedStickers: unlocked,
      stickerCounts,
    })
  }

  function flushGridMove() {
    const play = state.grid
    if (!play?.moving) {
      clearGridTimer()
      return
    }
    clearGridTimer()
    if (play.outcome === 'correct' || play.motion === 'cheer') {
      const next = arriveGridNext(play)
      if (next === 'done') finishGrid()
      else persistAll()
      return
    }
    restoreGrid(play)
    persistAll()
  }

  function startGrid() {
    clearGridTimer()
    state.grid = createGridPlay(makeGridRound(rng))
    state.gridSticker = ''
    cancelSpeech()
    state.view = 'grid'
    persistAll()
  }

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
  if (state.seesaw?.settled && !state.seesaw.accounted) finishSeesaw()
  if (state.bowl?.settled && !state.bowl.accounted) finishBowl()
  if (state.frog?.settled && !state.frog.accounted) finishFrog()
  if (state.train?.settled && !state.train.accounted) finishTrain()
  if (state.croc?.settled && !state.croc.accounted) finishCroc()
  if (state.squirrel?.settled && !state.squirrel.accounted) finishSquirrel()
  if (state.tenbox?.settled && !state.tenbox.accounted) finishTenbox()
  if (state.clock?.settled && !state.clock.accounted) finishClock()
  if (state.digital?.settled && !state.digital.accounted) finishDigital()
  if (state.shop?.settled && !state.shop.accounted) finishShop()
  if (state.grid?.settled && !state.grid.accounted) finishGrid()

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

  function cancelSpeech() {
    synthOf()?.cancel()
  }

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

  function flushAllMoves() {
    cancelSpeech()
    flushSeesawMove()
    flushBowlMove()
    flushFrogMove()
    flushTrainMove()
    flushCrocMove()
    flushSquirrelMove()
    flushTenboxMove()
    flushClockMove()
    flushDigitalMove()
    flushShopMove()
    flushGridMove()
  }

  function openSettings() {
    state.albumOpen = false
    flushAllMoves()
    if (state.view !== 'settings') {
      state.settingsOpenedView = state.view
    }
    state.settingsOpenedMode = state.mode
    state.resetConfirming = false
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
      clearBowlTimer()
      if (state.bowl) {
        state.bowl = createBowlPlay(makeNoZeroRound(state.mode, ROUND_SIZE, rng))
        state.bowlSticker = ''
      }
      clearCrocTimer()
      if (state.croc) {
        state.croc = createCrocPlay(makeCrocRound(state.mode, rng))
        state.crocSticker = ''
      }
      clearSquirrelTimer()
      if (state.squirrel) {
        state.squirrel = createSquirrelPlay(makeSquirrelRound(state.mode, rng))
        state.squirrelSticker = ''
      }
      clearTenboxTimer()
      if (state.tenbox) {
        state.tenbox = createTenboxPlay(makeTenboxRound(state.mode, rng))
        state.tenboxSticker = ''
      }
      startRound(state.mode)
      if (
        openedView === 'seesaw' ||
        openedView === 'seesawComplete' ||
        openedView === 'frog' ||
        openedView === 'frogComplete' ||
        openedView === 'train' ||
        openedView === 'trainComplete' ||
        openedView === 'clock' ||
        openedView === 'clockComplete' ||
        openedView === 'digital' ||
        openedView === 'digitalComplete' ||
        openedView === 'shop' ||
        openedView === 'shopComplete' ||
        openedView === 'grid' ||
        openedView === 'gridComplete'
      ) {
        state.view = openedView
        persistAll()
        return
      }
      if (openedView === 'bowl' || openedView === 'bowlComplete') {
        state.view = 'bowl'
        persistAll()
        if (state.bowl) startLiveBowlIntro(state.bowl)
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
    if (
      openedView === 'seesaw' ||
      openedView === 'seesawComplete' ||
      openedView === 'bowl' ||
      openedView === 'bowlComplete' ||
      openedView === 'frog' ||
      openedView === 'frogComplete' ||
      openedView === 'train' ||
      openedView === 'trainComplete' ||
      openedView === 'croc' ||
      openedView === 'crocComplete' ||
      openedView === 'squirrel' ||
      openedView === 'squirrelComplete' ||
      openedView === 'tenbox' ||
      openedView === 'tenboxComplete' ||
      openedView === 'clock' ||
      openedView === 'clockComplete' ||
      openedView === 'digital' ||
      openedView === 'digitalComplete' ||
      openedView === 'shop' ||
      openedView === 'shopComplete' ||
      openedView === 'grid' ||
      openedView === 'gridComplete'
    ) {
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

  function applyTenboxMode(mode: Mode) {
    if (mode === state.mode && state.tenbox && !state.tenbox.settled) return
    state.mode = mode
    sound.play('tap')
    startTenbox()
  }

  function applySquirrelMode(mode: Mode) {
    if (mode === state.mode && state.squirrel && !state.squirrel.settled) return
    state.mode = mode
    sound.play('tap')
    startSquirrel()
  }

  function applyClockFilter(filter: ClockFilter) {
    if (filter === state.clockFilter && state.clock && !state.clock.settled) return
    state.clockFilter = filter
    sound.play('tap')
    startClock()
  }

  function applyShopFilter(filter: ShopFilter) {
    if (filter === state.shopFilter && state.shop && !state.shop.settled) return
    state.shopFilter = filter
    sound.play('tap')
    startShop()
  }

  function anotherRound() {
    if (!state.settled || state.view !== 'complete') return
    state.albumOpen = false
    startRound(state.mode)
  }

  function openPractice() {
    state.albumOpen = false
    flushAllMoves()
    state.view = state.settled ? 'complete' : 'practice'
    persistAll()
  }

  function openSeesaw() {
    state.albumOpen = false
    flushAllMoves()
    if (state.seesaw?.settled) {
      state.view = 'seesawComplete'
      persistAll()
      return
    }
    if (!state.seesaw) {
      startSeesaw()
      return
    }
    state.view = 'seesaw'
    persistAll()
  }

  function openBowl() {
    state.albumOpen = false
    flushAllMoves()
    if (state.bowl?.settled) {
      state.view = 'bowlComplete'
      persistAll()
      return
    }
    if (!state.bowl) {
      startBowl()
      return
    }
    state.view = 'bowl'
    persistAll()
  }

  function openFrog() {
    state.albumOpen = false
    flushAllMoves()
    if (state.frog?.settled) {
      state.view = 'frogComplete'
      persistAll()
      return
    }
    if (!state.frog) {
      startFrog()
      return
    }
    state.view = 'frog'
    persistAll()
  }

  function openTrain() {
    state.albumOpen = false
    flushAllMoves()
    if (state.train?.settled) {
      state.view = 'trainComplete'
      persistAll()
      return
    }
    if (!state.train) {
      startTrain()
      return
    }
    state.view = 'train'
    persistAll()
  }

  function openCroc() {
    state.albumOpen = false
    flushAllMoves()
    if (state.croc?.settled) {
      state.view = 'crocComplete'
      persistAll()
      return
    }
    if (!state.croc) {
      startCroc()
      return
    }
    state.view = 'croc'
    persistAll()
  }

  function openSquirrel() {
    state.albumOpen = false
    flushAllMoves()
    if (state.squirrel?.settled) {
      state.view = 'squirrelComplete'
      persistAll()
      return
    }
    if (!state.squirrel) {
      startSquirrel()
      return
    }
    state.view = 'squirrel'
    persistAll()
  }

  function openTenbox() {
    state.albumOpen = false
    flushAllMoves()
    if (state.tenbox?.settled) {
      state.view = 'tenboxComplete'
      persistAll()
      return
    }
    if (!state.tenbox) {
      startTenbox()
      return
    }
    state.view = 'tenbox'
    persistAll()
  }

  function openClock() {
    state.albumOpen = false
    flushAllMoves()
    if (state.clock?.settled) {
      state.view = 'clockComplete'
      persistAll()
      return
    }
    if (!state.clock) {
      startClock()
      return
    }
    state.view = 'clock'
    persistAll()
  }

  function openDigital() {
    state.albumOpen = false
    flushAllMoves()
    if (state.digital?.settled) {
      state.view = 'digitalComplete'
      persistAll()
      return
    }
    if (!state.digital) {
      startDigital()
      return
    }
    state.view = 'digital'
    persistAll()
  }

  function openShop() {
    state.albumOpen = false
    flushAllMoves()
    if (state.shop?.settled) {
      state.view = 'shopComplete'
      persistAll()
      return
    }
    if (!state.shop) {
      startShop()
      return
    }
    state.view = 'shop'
    persistAll()
  }

  function openGrid() {
    state.albumOpen = false
    flushAllMoves()
    if (state.grid?.settled) {
      state.view = 'gridComplete'
      persistAll()
      return
    }
    if (!state.grid) {
      startGrid()
      return
    }
    state.view = 'grid'
    persistAll()
  }

  function switchPlay(kind: PlayKind) {
    if (playKindOf(state.view) === kind) return
    if (kind === 'practice') openPractice()
    else if (kind === 'seesaw') openSeesaw()
    else if (kind === 'bowl') openBowl()
    else if (kind === 'train') openTrain()
    else if (kind === 'croc') openCroc()
    else if (kind === 'squirrel') openSquirrel()
    else if (kind === 'tenbox') openTenbox()
    else if (kind === 'clock') openClock()
    else if (kind === 'digital') openDigital()
    else if (kind === 'shop') openShop()
    else if (kind === 'grid') openGrid()
    else openFrog()
  }

  function anotherFrog() {
    if (state.view !== 'frogComplete') return
    state.albumOpen = false
    startFrog()
  }

  function anotherTrain() {
    if (state.view !== 'trainComplete') return
    state.albumOpen = false
    startTrain()
  }

  function anotherCroc() {
    if (state.view !== 'crocComplete') return
    state.albumOpen = false
    startCroc()
  }

  function anotherSquirrel() {
    if (state.view !== 'squirrelComplete') return
    state.albumOpen = false
    startSquirrel()
  }

  function anotherTenbox() {
    if (state.view !== 'tenboxComplete') return
    state.albumOpen = false
    startTenbox()
  }

  function anotherClock() {
    if (state.view !== 'clockComplete') return
    state.albumOpen = false
    startClock()
  }

  function anotherDigital() {
    if (state.view !== 'digitalComplete') return
    state.albumOpen = false
    startDigital()
  }

  function anotherShop() {
    if (state.view !== 'shopComplete') return
    state.albumOpen = false
    startShop()
  }

  function anotherGrid() {
    if (state.view !== 'gridComplete') return
    state.albumOpen = false
    startGrid()
  }

  function anotherSeesaw() {
    if (state.view !== 'seesawComplete') return
    state.albumOpen = false
    startSeesaw()
  }

  function anotherBowl() {
    if (state.view !== 'bowlComplete') return
    state.albumOpen = false
    startBowl()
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
    clearSeesawTimer()
    clearBowlTimer()
    clearFrogTimer()
    clearTrainTimer()
    clearCrocTimer()
    clearSquirrelTimer()
    clearTenboxTimer()
    clearClockTimer()
    clearDigitalTimer()
    clearShopTimer()
    clearGridTimer()
    state.writable = true
    state.storageMessage = ''
    state.stats = { ...DEFAULT_SAVE }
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

  function withSeesaw(action: (play: SeesawPlay) => void) {
    const play = state.seesaw
    if (!play || state.view !== 'seesaw' || play.settled) return
    action(play)
  }

  function seesawTapDigit(digit: string) {
    withSeesaw((play) => {
      if (tapSeesawDigit(play, digit)) {
        sound.play('tap')
        persistAll()
      }
    })
  }

  function seesawTapDelete() {
    withSeesaw((play) => {
      if (tapSeesawDelete(play)) {
        sound.play('tap')
        persistAll()
      }
    })
  }

  function queueSeesaw(ms: number, fn: () => void) {
    clearSeesawTimer()
    seesawTimer = delay(() => {
      seesawTimer = 0
      fn()
    }, ms)
  }

  function runSeesawArrive() {
    const play = state.seesaw
    if (!play?.moving) return
    const next = arriveSeesawNext(play)
    if (next === 'done') finishSeesaw()
    else persistAll()
  }

  function runSeesawRestore() {
    const play = state.seesaw
    if (!play?.moving) return
    restoreSeesaw(play)
    persistAll()
  }

  function seesawTapConfirm() {
    withSeesaw((play) => {
      const result = confirmSeesaw(play)
      if (result === 'empty' || result === 'locked') return
      persistAll()
      if (result === 'correct') {
        sound.play('correct')
        if (reducedMotion()) {
          beginSeesawCheer(play)
          persistAll()
          queueSeesaw(SEESAW_CELEBRATE_MS, runSeesawArrive)
        } else {
          queueSeesaw(SEESAW_LEVEL_MS, () => {
            const current = state.seesaw
            if (!current?.moving) return
            beginSeesawCheer(current)
            persistAll()
            queueSeesaw(SEESAW_CELEBRATE_MS, runSeesawArrive)
          })
        }
        return
      }
      sound.play('wrong')
      queueSeesaw(SEESAW_HOLD_MS, runSeesawRestore)
    })
  }

  function seesawHelp() {
    withSeesaw((play) => {
      if (!tapSeesawHelp(play)) return
      persistAll()
      sayChinese(zhCount(seesawTarget(play.problems[play.index]!)))
    })
  }

  function withBowl(action: (play: BowlPlay) => void) {
    const play = state.bowl
    if (!play || state.view !== 'bowl' || play.settled) return
    action(play)
  }

  function bowlTapDigit(digit: string) {
    withBowl((play) => {
      if (tapBowlDigit(play, digit)) {
        sound.play('tap')
        persistAll()
      }
    })
  }

  function bowlTapDelete() {
    withBowl((play) => {
      if (tapBowlDelete(play)) {
        sound.play('tap')
        persistAll()
      }
    })
  }

  function queueBowl(ms: number, fn: () => void) {
    clearBowlTimer()
    bowlTimer = delay(() => {
      bowlTimer = 0
      fn()
    }, ms)
  }

  function runBowlArrive() {
    const play = state.bowl
    if (!play?.moving) return
    const next = arriveBowlNext(play)
    if (next === 'done') finishBowl()
    else {
      persistAll()
      startLiveBowlIntro(play)
    }
  }

  function runBowlRestore() {
    const play = state.bowl
    if (!play?.moving) return
    restoreBowl(play)
    persistAll()
  }

  function bowlTapConfirm() {
    withBowl((play) => {
      const result = confirmBowl(play)
      if (result === 'empty' || result === 'locked') return
      persistAll()
      if (result === 'correct') {
        sound.play('correct')
        queueBowl(BOWL_CELEBRATE_MS, runBowlArrive)
        return
      }
      sound.play('wrong')
      queueBowl(BOWL_SHAKE_MS, runBowlRestore)
    })
  }

  function bowlHelp() {
    withBowl((play) => {
      if (!tapBowlHelp(play)) return
      persistAll()
      sayChinese(zhCount(bowlTotal(play.problems[play.index]!)))
    })
  }

  function withFrog(action: (play: FrogPlay) => void) {
    const play = state.frog
    if (!play || state.view !== 'frog' || play.settled) return
    action(play)
  }

  function frogPick(pad: number) {
    withFrog((play) => {
      if (selectFrogPad(play, pad)) {
        sound.play('tap')
        persistAll()
      }
    })
  }

  function queueFrog(ms: number, fn: () => void) {
    clearFrogTimer()
    frogTimer = delay(() => {
      frogTimer = 0
      fn()
    }, ms)
  }

  function runFrogArrive() {
    const play = state.frog
    if (!play?.moving) return
    const next = arriveFrogNext(play)
    if (next === 'done') finishFrog()
    else persistAll()
  }

  function runFrogRestore() {
    const play = state.frog
    if (!play?.moving) return
    restoreFrog(play)
    persistAll()
  }

  function runFrogReturn() {
    const play = state.frog
    if (!play?.moving) return
    beginFrogReturn(play)
    queueFrog(reducedMotion() ? 0 : FROG_RETURN_MS, runFrogRestore)
  }

  function runFrogLanded() {
    const play = state.frog
    if (!play?.moving) return
    if (play.outcome === 'correct') {
      sound.play('correct')
      beginFrogCheer(play)
      persistAll()
      queueFrog(FROG_CHEER_MS, runFrogArrive)
      return
    }
    sound.play('wrong')
    beginFrogSplash(play)
    queueFrog(reducedMotion() ? 0 : FROG_SPLASH_MS, runFrogReturn)
  }

  function runFrogHop() {
    const play = state.frog
    if (!play?.moving || play.motion !== 'hop') return
    const step = advanceHop(play)
    if (step === 'mid') {
      sound.play('hop')
      queueFrog(FROG_HOP_MS, runFrogHop)
      return
    }
    sound.play('hop')
    runFrogLanded()
  }

  function frogJump() {
    withFrog((play) => {
      const result = confirmFrog(play)
      if (result === 'empty' || result === 'locked') return
      persistAll()
      if (reducedMotion()) {
        play.pad = play.picked
        runFrogLanded()
        return
      }
      sound.play('hop')
      queueFrog(FROG_HOP_MS, runFrogHop)
    })
  }

  function withTrain(action: (play: TrainPlay) => void) {
    const play = state.train
    if (!play || state.view !== 'train' || play.settled) return
    action(play)
  }

  function queueTrain(ms: number, fn: () => void) {
    clearTrainTimer()
    trainTimer = delay(() => {
      trainTimer = 0
      fn()
    }, ms)
  }

  function trainTapCar(carId: string) {
    withTrain((play) => {
      if (tapTrainCar(play, carId)) {
        sound.play('tap')
        persistAll()
      }
    })
  }

  function trainUndo() {
    withTrain((play) => {
      if (tapTrainUndo(play)) {
        sound.play('tap')
        persistAll()
      }
    })
  }

  function trainHelp() {
    withTrain((play) => {
      if (!tapTrainHelp(play)) return
      persistAll()
      sayChinese(zhCount(currentTrainProblem(play).target))
    })
  }

  function trainConfirm() {
    withTrain((play) => {
      const result = confirmTrain(play)
      if (result === 'empty' || result === 'locked') return
      persistAll()
      if (result === 'correct') {
        sound.play('correct')
        queueTrain(TRAIN_DEPART_MS, () => {
          const current = state.train
          if (!current?.moving) return
          const next = arriveTrainNext(current)
          if (next === 'done') finishTrain()
          else persistAll()
        })
        return
      }
      sound.play('wrong')
      queueTrain(TRAIN_HOLD_MS, () => {
        const current = state.train
        if (!current?.moving) return
        restoreTrain(current)
        persistAll()
      })
    })
  }

  function withCroc(action: (play: CrocPlay) => void) {
    const play = state.croc
    if (!play || state.view !== 'croc' || play.settled) return
    action(play)
  }

  function queueCroc(ms: number, fn: () => void) {
    clearCrocTimer()
    crocTimer = delay(() => {
      crocTimer = 0
      fn()
    }, ms)
  }

  function crocToggleHint() {
    withCroc((play) => {
      if (toggleCrocHint(play)) {
        sound.play('tap')
        persistAll()
      }
    })
  }

  function crocChoose(sign: CrocSign) {
    withCroc((play) => {
      const result = chooseCrocSign(play, sign)
      if (result === 'locked') return
      persistAll()
      if (result === 'correct') {
        sound.play('correct')
        queueCroc(CROC_CHOMP_MS, () => {
          const current = state.croc
          if (!current?.moving) return
          const next = arriveCrocNext(current)
          if (next === 'done') finishCroc()
          else persistAll()
        })
        return
      }
      sound.play('wrong')
      queueCroc(CROC_SHAKE_MS, () => {
        const current = state.croc
        if (!current?.moving) return
        restoreCroc(current)
        persistAll()
      })
    })
  }

  function withSquirrel(action: (play: SquirrelPlay) => void) {
    const play = state.squirrel
    if (!play || state.view !== 'squirrel' || play.settled) return
    action(play)
  }

  function queueSquirrel(ms: number, fn: () => void) {
    clearSquirrelTimer()
    squirrelTimer = delay(() => {
      squirrelTimer = 0
      fn()
    }, ms)
  }

  function squirrelTapDigit(digit: string) {
    withSquirrel((play) => {
      if (tapSquirrelDigit(play, digit)) {
        sound.play('tap')
        persistAll()
      }
    })
  }

  function squirrelTapDelete() {
    withSquirrel((play) => {
      if (tapSquirrelDelete(play)) {
        sound.play('tap')
        persistAll()
      }
    })
  }

  function squirrelToggleHint() {
    withSquirrel((play) => {
      if (toggleSquirrelHint(play)) {
        sound.play('tap')
        persistAll()
      }
    })
  }

  function squirrelSpeak() {
    withSquirrel((play) => {
      const p = currentSquirrelProblem(play)
      const w1 = p.op1 === '+' ? '加' : '减'
      const w2 = p.op2 === '+' ? '加' : '减'
      sayChinese(`${zhCount(p.start)}，${w1}${zhCount(p.step1)}，再${w2}${zhCount(p.step2)}`)
    })
  }

  function squirrelTapConfirm() {
    withSquirrel((play) => {
      const result = confirmSquirrel(play)
      if (result === 'empty' || result === 'locked') return
      persistAll()
      if (result === 'correct') {
        sound.play('correct')
        queueSquirrel(SQUIRREL_CHEER_MS, () => {
          const current = state.squirrel
          if (!current?.moving) return
          const next = arriveSquirrelNext(current)
          if (next === 'done') finishSquirrel()
          else persistAll()
        })
        return
      }
      sound.play('wrong')
      queueSquirrel(SQUIRREL_SHAKE_MS, () => {
        const current = state.squirrel
        if (!current?.moving) return
        restoreSquirrel(current)
        persistAll()
      })
    })
  }

  function withTenbox(action: (play: TenboxPlay) => void) {
    const play = state.tenbox
    if (!play || state.view !== 'tenbox' || play.settled) return
    action(play)
  }

  function queueTenbox(ms: number, fn: () => void) {
    clearTenboxTimer()
    tenboxTimer = delay(() => {
      tenboxTimer = 0
      fn()
    }, ms)
  }

  function tenboxTapDigit(digit: string) {
    withTenbox((play) => {
      if (tapTenboxDigit(play, digit)) {
        sound.play('tap')
        persistAll()
      }
    })
  }

  function tenboxTapDelete() {
    withTenbox((play) => {
      if (tapTenboxDelete(play)) {
        sound.play('tap')
        persistAll()
      }
    })
  }

  function tenboxToggleHint() {
    withTenbox((play) => {
      if (toggleTenboxHint(play)) {
        sound.play('tap')
        persistAll()
      }
    })
  }

  function tenboxTapConfirm() {
    withTenbox((play) => {
      const result = confirmTenbox(play)
      if (result === 'empty' || result === 'locked') return
      persistAll()
      if (result === 'correct') {
        sound.play('correct')
        queueTenbox(TENBOX_CHEER_MS, () => {
          const current = state.tenbox
          if (!current?.moving) return
          const next = arriveTenboxNext(current)
          if (next === 'done') finishTenbox()
          else persistAll()
        })
        return
      }
      sound.play('wrong')
      queueTenbox(TENBOX_SHAKE_MS, () => {
        const current = state.tenbox
        if (!current?.moving) return
        restoreTenbox(current)
        persistAll()
      })
    })
  }

  function withClock(action: (play: ClockPlay) => void) {
    const play = state.clock
    if (!play || state.view !== 'clock' || play.settled) return
    action(play)
  }

  function queueClock(ms: number, fn: () => void) {
    clearClockTimer()
    clockTimer = delay(() => {
      clockTimer = 0
      fn()
    }, ms)
  }

  function clockToggleHint() {
    withClock((play) => {
      if (toggleClockHint(play)) {
        sound.play('tap')
        persistAll()
      }
    })
  }

  function clockSpeak() {
    withClock((play) => {
      const p = currentClockProblem(play)
      if (play.motion === 'ring') {
        sayChinese(formatClockChinese(p.target))
        return
      }
      sayChinese('看看短红针和长绿针，现在是几点呢')
    })
  }

  function clockChoose(key: string) {
    withClock((play) => {
      const target = currentClockProblem(play).target
      const result = chooseClockTime(play, key)
      if (result === 'locked' || result === 'invalid') return
      persistAll()
      if (result === 'correct') {
        sound.play('correct')
        sayChinese(formatClockChinese(target))
        queueClock(CLOCK_RING_MS, () => {
          const current = state.clock
          if (!current?.moving) return
          const next = arriveClockNext(current)
          if (next === 'done') finishClock()
          else persistAll()
        })
        return
      }
      sound.play('wrong')
      queueClock(CLOCK_SHAKE_MS, () => {
        const current = state.clock
        if (!current?.moving) return
        restoreClock(current)
        persistAll()
      })
    })
  }

  function withDigital(action: (play: DigitalPlay) => void) {
    const play = state.digital
    if (!play || state.view !== 'digital' || play.settled) return
    action(play)
  }

  function queueDigital(ms: number, fn: () => void) {
    clearDigitalTimer()
    digitalTimer = delay(() => {
      digitalTimer = 0
      fn()
    }, ms)
  }

  function digitalToggleHint() {
    withDigital((play) => {
      if (toggleDigitalHint(play)) {
        sound.play('tap')
        persistAll()
      }
    })
  }

  function digitalChoose(key: string) {
    withDigital((play) => {
      const result = chooseDigitalTime(play, key)
      if (result === 'locked' || result === 'invalid') return
      persistAll()
      if (result === 'correct') {
        sound.play('correct')
        queueDigital(DIGITAL_BEEP_MS, () => {
          const current = state.digital
          if (!current?.moving) return
          const next = arriveDigitalNext(current)
          if (next === 'done') finishDigital()
          else persistAll()
        })
        return
      }
      sound.play('wrong')
      queueDigital(DIGITAL_SHAKE_MS, () => {
        const current = state.digital
        if (!current?.moving) return
        restoreDigital(current)
        persistAll()
      })
    })
  }

  function withShop(action: (play: ShopPlay) => void) {
    const play = state.shop
    if (!play || state.view !== 'shop' || play.settled) return
    action(play)
  }

  function queueShop(ms: number, fn: () => void) {
    clearShopTimer()
    shopTimer = delay(() => {
      shopTimer = 0
      fn()
    }, ms)
  }

  function shopAddCoin(coin: ShopCoin) {
    withShop((play) => {
      if (addShopCoin(play, coin)) {
        sound.play('tap')
        persistAll()
      }
    })
  }

  function shopRemoveCoinAt(idx: number) {
    withShop((play) => {
      if (removeShopCoinAt(play, idx)) {
        sound.play('tap')
        persistAll()
      }
    })
  }

  function shopUndoCoin() {
    withShop((play) => {
      if (undoShopCoin(play)) {
        sound.play('tap')
        persistAll()
      }
    })
  }

  function shopClearTray() {
    withShop((play) => {
      if (clearShopTray(play)) {
        sound.play('tap')
        persistAll()
      }
    })
  }

  function shopToggleHint() {
    withShop((play) => {
      if (toggleShopHint(play)) {
        sound.play('tap')
        persistAll()
      }
    })
  }

  function shopSpeak() {
    withShop((play) => {
      const p = currentShopProblem(play)
      const item = shopItemOf(p.item)
      if (p.kind === 'change') {
        sayChinese(`买${item.name}${p.price}元，客人付了${p.paid}元，要找多少钱`)
        return
      }
      sayChinese(`买${item.name}要${p.price}元，请放硬币付钱`)
    })
  }

  function shopConfirm() {
    withShop((play) => {
      const result = confirmShop(play)
      if (result === 'empty' || result === 'locked') return
      persistAll()
      if (result === 'correct') {
        sound.play('correct')
        queueShop(SHOP_CHEER_MS, () => {
          const current = state.shop
          if (!current?.moving) return
          const next = arriveShopNext(current)
          if (next === 'done') finishShop()
          else persistAll()
        })
        return
      }
      sound.play('wrong')
      queueShop(SHOP_HOLD_MS, () => {
        const current = state.shop
        if (!current?.moving) return
        restoreShop(current)
        persistAll()
      })
    })
  }

  function withGrid(action: (play: GridPlay) => void) {
    const play = state.grid
    if (!play || state.view !== 'grid' || play.settled) return
    action(play)
  }

  function queueGrid(ms: number, fn: () => void) {
    clearGridTimer()
    gridTimer = delay(() => {
      gridTimer = 0
      fn()
    }, ms)
  }

  function gridTapDigit(digit: string) {
    withGrid((play) => {
      if (tapGridDigit(play, digit)) {
        sound.play('tap')
        persistAll()
      }
    })
  }

  function gridTapDelete() {
    withGrid((play) => {
      if (tapGridDelete(play)) {
        sound.play('tap')
        persistAll()
      }
    })
  }

  function gridToggleHint() {
    withGrid((play) => {
      if (toggleGridHint(play)) {
        sound.play('tap')
        persistAll()
      }
    })
  }

  function gridSpeak() {
    withGrid((play) => {
      const p = currentGridProblem(play)
      if (p.kind === 'cross') {
        sayChinese('看看百数表，问号格里应该填几')
        return
      }
      sayChinese('找找数字规律，问号格里应该填几')
    })
  }

  function gridTapConfirm() {
    withGrid((play) => {
      const result = confirmGrid(play)
      if (result === 'empty' || result === 'locked') return
      persistAll()
      if (result === 'correct') {
        sound.play('correct')
        queueGrid(GRID_CHEER_MS, () => {
          const current = state.grid
          if (!current?.moving) return
          const next = arriveGridNext(current)
          if (next === 'done') finishGrid()
          else persistAll()
        })
        return
      }
      sound.play('wrong')
      queueGrid(GRID_SHAKE_MS, () => {
        const current = state.grid
        if (!current?.moving) return
        restoreGrid(current)
        persistAll()
      })
    })
  }

  function handleKeydown(event: KeyboardEvent) {
    dispatchSessionKeydown(event, state, {
      closeAlbum,
      closeSettings,
      tapDigit,
      tapDelete,
      tapConfirm,
      seesawTapDigit,
      seesawTapDelete,
      seesawTapConfirm,
      bowlTapDigit,
      bowlTapDelete,
      bowlTapConfirm,
      frogPick,
      frogJump,
      trainTapCar,
      trainUndo,
      trainConfirm,
      crocChoose,
      squirrelTapDigit,
      squirrelTapDelete,
      squirrelTapConfirm,
      tenboxTapDigit,
      tenboxTapDelete,
      tenboxTapConfirm,
      clockChoose,
      digitalChoose,
      shopAddCoin,
      shopUndoCoin,
      shopConfirm,
      gridTapDigit,
      gridTapDelete,
      gridTapConfirm,
      anotherRound,
      anotherSeesaw,
      anotherBowl,
      anotherFrog,
      anotherTrain,
      anotherCroc,
      anotherSquirrel,
      anotherTenbox,
      anotherClock,
      anotherDigital,
      anotherShop,
      anotherGrid,
    })
  }

  function dispose() {
    clearSeesawTimer()
    clearBowlTimer()
    clearFrogTimer()
    clearTrainTimer()
    clearCrocTimer()
    clearSquirrelTimer()
    clearTenboxTimer()
    clearClockTimer()
    clearDigitalTimer()
    clearShopTimer()
    clearGridTimer()
    cancelSpeech()
  }

  return {
    state,
    unlockedStickers: () => currentUnlocked(),
    openAlbum,
    closeAlbum,
    playAlbumTap,
    setSoundEnabled,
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
    applyTenboxMode,
    applySquirrelMode,
    applyClockFilter,
    applyShopFilter,
    restartPracticeRound,
    anotherRound,
    openPractice,
    openSeesaw,
    openBowl,
    switchPlay,
    anotherSeesaw,
    anotherBowl,
    openFrog,
    anotherFrog,
    frogPick,
    frogJump,
    flushFrogMove,
    openTrain,
    anotherTrain,
    trainTapCar,
    trainUndo,
    trainHelp,
    trainConfirm,
    flushTrainMove,
    openCroc,
    anotherCroc,
    crocChoose,
    crocToggleHint,
    flushCrocMove,
    openSquirrel,
    anotherSquirrel,
    squirrelTapDigit,
    squirrelTapDelete,
    squirrelTapConfirm,
    squirrelToggleHint,
    squirrelSpeak,
    flushSquirrelMove,
    openTenbox,
    anotherTenbox,
    tenboxTapDigit,
    tenboxTapDelete,
    tenboxTapConfirm,
    tenboxToggleHint,
    flushTenboxMove,
    openClock,
    anotherClock,
    clockChoose,
    clockToggleHint,
    clockSpeak,
    flushClockMove,
    openDigital,
    anotherDigital,
    digitalChoose,
    digitalToggleHint,
    flushDigitalMove,
    openShop,
    anotherShop,
    shopAddCoin,
    shopRemoveCoinAt,
    shopUndoCoin,
    shopClearTray,
    shopToggleHint,
    shopSpeak,
    shopConfirm,
    flushShopMove,
    openGrid,
    anotherGrid,
    gridTapDigit,
    gridTapDelete,
    gridTapConfirm,
    gridToggleHint,
    gridSpeak,
    flushGridMove,
    requestReset,
    cancelReset,
    confirmReset,
    handleKeydown,
    seesawTapDigit,
    seesawTapDelete,
    seesawTapConfirm,
    seesawHelp,
    flushSeesawMove,
    bowlTapDigit,
    bowlTapDelete,
    bowlTapConfirm,
    bowlHelp,
    flushBowlMove,
    cancelSpeech,
    dispose,
  }
}

export type AppSession = ReturnType<typeof createAppSession>
