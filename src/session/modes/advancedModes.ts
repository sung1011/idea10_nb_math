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
} from '../../logic/clockMove'
import {
  clockKey,
  formatClockChinese,
  makeClockRound,
  parseClockKey,
  type ClockFilter,
} from '../../logic/clockProblem'
import {
  arriveDigitalNext,
  chooseDigitalTime,
  createDigitalPlay,
  DIGITAL_BEEP_MS,
  DIGITAL_SHAKE_MS,
  restoreDigital,
  toggleDigitalHint,
  type DigitalPlay,
} from '../../logic/digitalMove'
import { digitalKey, makeDigitalRound, parseDigitalKey } from '../../logic/digitalProblem'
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
} from '../../logic/gridMove'
import { gridKey, makeGridRound, parseGridKey } from '../../logic/gridProblem'
import {
  mistakeTagForClock,
  mistakeTagForDigital,
  mistakeTagForGrid,
  mistakeTagForShop,
  mistakeTagForSquirrel,
  mistakeTagForTenbox,
} from '../../logic/learningState'
import { ROUND_SIZE, type Mode } from '../../logic/makeProblem'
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
} from '../../logic/shopMove'
import {
  makeShopRound,
  parseShopKey,
  shopItemOf,
  shopKey,
  type ShopCoin,
  type ShopFilter,
} from '../../logic/shopProblem'
import { zhCount } from '../../logic/speakTask'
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
} from '../../logic/squirrelMove'
import { makeSquirrelRound, parseSquirrelKey, squirrelSignature } from '../../logic/squirrelProblem'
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
} from '../../logic/tenboxMove'
import { makeTenboxRound, parseTenboxKey, tenboxSignature } from '../../logic/tenboxProblem'
import { createTimerSlot, type SessionContext } from '../sessionShared'

export function createAdvancedModes(ctx: SessionContext) {
  const {
    state,
    rng,
    sound,
    sayChinese,
    cancelSpeech,
    persistAll,
    awardSticker,
    missedFor,
    difficultyFor,
    recordLearning,
  } = ctx

  const squirrelTimer = createTimerSlot(ctx.delay, ctx.cancelDelay)
  const tenboxTimer = createTimerSlot(ctx.delay, ctx.cancelDelay)
  const clockTimer = createTimerSlot(ctx.delay, ctx.cancelDelay)
  const digitalTimer = createTimerSlot(ctx.delay, ctx.cancelDelay)
  const shopTimer = createTimerSlot(ctx.delay, ctx.cancelDelay)
  const gridTimer = createTimerSlot(ctx.delay, ctx.cancelDelay)

  // --- Squirrel ---
  function finishSquirrel() {
    const play = state.squirrel
    if (!play || !play.settled || play.accounted) return
    play.accounted = true
    const { id, unlocked, stickerCounts } = awardSticker()
    state.stickers.squirrel = id
    state.view = 'squirrelComplete'
    const ok = persistAll({
      ...state.stats,
      squirrelRoundsCompleted: (state.stats.squirrelRoundsCompleted ?? 0) + 1,
      squirrelFirstTryCorrect: (state.stats.squirrelFirstTryCorrect ?? 0) + play.firstTryThisRound,
      squirrelHintCount: (state.stats.squirrelHintCount ?? 0) + play.hintThisRound,
      unlockedStickers: unlocked,
      stickerCounts,
    })
    if (ok) {
      recordLearning({
        kind: 'squirrel',
        problems: play.problems,
        wrongOnce: play.wrongOnce,
        firstTry: play.firstTryThisRound,
        keyOf: squirrelSignature,
        isValidKey: (k) => parseSquirrelKey(k) !== null,
        mistakeTagOf: mistakeTagForSquirrel,
      })
    }
  }

  function flushSquirrelMove() {
    const play = state.squirrel
    if (!play?.moving) {
      squirrelTimer.clear()
      return
    }
    squirrelTimer.clear()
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
    squirrelTimer.clear()
    state.squirrel = createSquirrelPlay(
      makeSquirrelRound(state.mode, rng, ROUND_SIZE, missedFor('squirrel'), difficultyFor('squirrel')),
    )
    state.stickers.squirrel = ''
    cancelSpeech()
    state.view = 'squirrel'
    persistAll()
  }

  function openSquirrel() {
    state.albumOpen = false
    ctx.flushAllMoves()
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

  function anotherSquirrel() {
    if (state.view !== 'squirrelComplete') return
    state.albumOpen = false
    startSquirrel()
  }

  function applySquirrelMode(mode: Mode) {
    if (mode === state.mode && state.squirrel && !state.squirrel.settled) return
    state.mode = mode
    sound.play('tap')
    startSquirrel()
  }

  function withSquirrel(action: (play: SquirrelPlay) => void) {
    const play = state.squirrel
    if (!play || state.view !== 'squirrel' || play.settled) return
    action(play)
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
        squirrelTimer.queue(SQUIRREL_CHEER_MS, () => {
          const current = state.squirrel
          if (!current?.moving) return
          const next = arriveSquirrelNext(current)
          if (next === 'done') finishSquirrel()
          else persistAll()
        })
        return
      }
      sound.play('wrong')
      squirrelTimer.queue(SQUIRREL_SHAKE_MS, () => {
        const current = state.squirrel
        if (!current?.moving) return
        restoreSquirrel(current)
        persistAll()
      })
    })
  }

  // --- Tenbox ---
  function finishTenbox() {
    const play = state.tenbox
    if (!play || !play.settled || play.accounted) return
    play.accounted = true
    const { id, unlocked, stickerCounts } = awardSticker()
    state.stickers.tenbox = id
    state.view = 'tenboxComplete'
    const ok = persistAll({
      ...state.stats,
      tenboxRoundsCompleted: (state.stats.tenboxRoundsCompleted ?? 0) + 1,
      tenboxFirstTryCorrect: (state.stats.tenboxFirstTryCorrect ?? 0) + play.firstTryThisRound,
      tenboxHintCount: (state.stats.tenboxHintCount ?? 0) + play.hintThisRound,
      unlockedStickers: unlocked,
      stickerCounts,
    })
    if (ok) {
      recordLearning({
        kind: 'tenbox',
        problems: play.problems,
        wrongOnce: play.wrongOnce,
        firstTry: play.firstTryThisRound,
        keyOf: tenboxSignature,
        isValidKey: (k) => parseTenboxKey(k) !== null,
        mistakeTagOf: mistakeTagForTenbox,
      })
    }
  }

  function flushTenboxMove() {
    const play = state.tenbox
    if (!play?.moving) {
      tenboxTimer.clear()
      return
    }
    tenboxTimer.clear()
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
    tenboxTimer.clear()
    state.tenbox = createTenboxPlay(
      makeTenboxRound(state.mode, rng, ROUND_SIZE, missedFor('tenbox'), difficultyFor('tenbox')),
    )
    state.stickers.tenbox = ''
    cancelSpeech()
    state.view = 'tenbox'
    persistAll()
  }

  function openTenbox() {
    state.albumOpen = false
    ctx.flushAllMoves()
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

  function anotherTenbox() {
    if (state.view !== 'tenboxComplete') return
    state.albumOpen = false
    startTenbox()
  }

  function applyTenboxMode(mode: Mode) {
    if (mode === state.mode && state.tenbox && !state.tenbox.settled) return
    state.mode = mode
    sound.play('tap')
    startTenbox()
  }

  function withTenbox(action: (play: TenboxPlay) => void) {
    const play = state.tenbox
    if (!play || state.view !== 'tenbox' || play.settled) return
    action(play)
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
        tenboxTimer.queue(TENBOX_CHEER_MS, () => {
          const current = state.tenbox
          if (!current?.moving) return
          const next = arriveTenboxNext(current)
          if (next === 'done') finishTenbox()
          else persistAll()
        })
        return
      }
      sound.play('wrong')
      tenboxTimer.queue(TENBOX_SHAKE_MS, () => {
        const current = state.tenbox
        if (!current?.moving) return
        restoreTenbox(current)
        persistAll()
      })
    })
  }

  // --- Clock ---
  function finishClock() {
    const play = state.clock
    if (!play || !play.settled || play.accounted) return
    play.accounted = true
    const { id, unlocked, stickerCounts } = awardSticker()
    state.stickers.clock = id
    state.view = 'clockComplete'
    const ok = persistAll({
      ...state.stats,
      clockRoundsCompleted: (state.stats.clockRoundsCompleted ?? 0) + 1,
      clockFirstTryCorrect: (state.stats.clockFirstTryCorrect ?? 0) + play.firstTryThisRound,
      clockHintCount: (state.stats.clockHintCount ?? 0) + play.hintThisRound,
      unlockedStickers: unlocked,
      stickerCounts,
    })
    if (ok) {
      recordLearning({
        kind: 'clock',
        problems: play.problems,
        wrongOnce: play.wrongOnce,
        firstTry: play.firstTryThisRound,
        keyOf: (problem) => clockKey(problem.target),
        isValidKey: (k) => parseClockKey(k) !== null,
        mistakeTagOf: mistakeTagForClock,
      })
    }
  }

  function flushClockMove() {
    const play = state.clock
    if (!play?.moving) {
      clockTimer.clear()
      return
    }
    clockTimer.clear()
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
    clockTimer.clear()
    state.clock = createClockPlay(
      makeClockRound(rng, ROUND_SIZE, state.clockFilter, missedFor('clock'), difficultyFor('clock')),
    )
    state.stickers.clock = ''
    cancelSpeech()
    state.view = 'clock'
    persistAll()
  }

  function openClock() {
    state.albumOpen = false
    ctx.flushAllMoves()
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

  function anotherClock() {
    if (state.view !== 'clockComplete') return
    state.albumOpen = false
    startClock()
  }

  function applyClockFilter(filter: ClockFilter) {
    if (filter === state.clockFilter && state.clock && !state.clock.settled) return
    state.clockFilter = filter
    sound.play('tap')
    startClock()
  }

  function withClock(action: (play: ClockPlay) => void) {
    const play = state.clock
    if (!play || state.view !== 'clock' || play.settled) return
    action(play)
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
        clockTimer.queue(CLOCK_RING_MS, () => {
          const current = state.clock
          if (!current?.moving) return
          const next = arriveClockNext(current)
          if (next === 'done') finishClock()
          else persistAll()
        })
        return
      }
      sound.play('wrong')
      clockTimer.queue(CLOCK_SHAKE_MS, () => {
        const current = state.clock
        if (!current?.moving) return
        restoreClock(current)
        persistAll()
      })
    })
  }

  // --- Digital ---
  function finishDigital() {
    const play = state.digital
    if (!play || !play.settled || play.accounted) return
    play.accounted = true
    const { id, unlocked, stickerCounts } = awardSticker()
    state.stickers.digital = id
    state.view = 'digitalComplete'
    const ok = persistAll({
      ...state.stats,
      digitalRoundsCompleted: (state.stats.digitalRoundsCompleted ?? 0) + 1,
      digitalFirstTryCorrect: (state.stats.digitalFirstTryCorrect ?? 0) + play.firstTryThisRound,
      digitalHintCount: (state.stats.digitalHintCount ?? 0) + play.hintThisRound,
      unlockedStickers: unlocked,
      stickerCounts,
    })
    if (ok) {
      recordLearning({
        kind: 'digital',
        problems: play.problems,
        wrongOnce: play.wrongOnce,
        firstTry: play.firstTryThisRound,
        keyOf: (problem) => digitalKey(problem.target),
        isValidKey: (k) => parseDigitalKey(k) !== null,
        mistakeTagOf: mistakeTagForDigital,
      })
    }
  }

  function flushDigitalMove() {
    const play = state.digital
    if (!play?.moving) {
      digitalTimer.clear()
      return
    }
    digitalTimer.clear()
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
    digitalTimer.clear()
    state.digital = createDigitalPlay(
      makeDigitalRound(rng, ROUND_SIZE, missedFor('digital'), difficultyFor('digital')),
    )
    state.stickers.digital = ''
    cancelSpeech()
    state.view = 'digital'
    persistAll()
  }

  function openDigital() {
    state.albumOpen = false
    ctx.flushAllMoves()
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

  function anotherDigital() {
    if (state.view !== 'digitalComplete') return
    state.albumOpen = false
    startDigital()
  }

  function withDigital(action: (play: DigitalPlay) => void) {
    const play = state.digital
    if (!play || state.view !== 'digital' || play.settled) return
    action(play)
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
        digitalTimer.queue(DIGITAL_BEEP_MS, () => {
          const current = state.digital
          if (!current?.moving) return
          const next = arriveDigitalNext(current)
          if (next === 'done') finishDigital()
          else persistAll()
        })
        return
      }
      sound.play('wrong')
      digitalTimer.queue(DIGITAL_SHAKE_MS, () => {
        const current = state.digital
        if (!current?.moving) return
        restoreDigital(current)
        persistAll()
      })
    })
  }

  // --- Shop ---
  function finishShop() {
    const play = state.shop
    if (!play || !play.settled || play.accounted) return
    play.accounted = true
    const { id, unlocked, stickerCounts } = awardSticker()
    state.stickers.shop = id
    state.view = 'shopComplete'
    const ok = persistAll({
      ...state.stats,
      shopRoundsCompleted: (state.stats.shopRoundsCompleted ?? 0) + 1,
      shopFirstTryCorrect: (state.stats.shopFirstTryCorrect ?? 0) + play.firstTryThisRound,
      shopHintCount: (state.stats.shopHintCount ?? 0) + play.hintThisRound,
      unlockedStickers: unlocked,
      stickerCounts,
    })
    if (ok) {
      recordLearning({
        kind: 'shop',
        problems: play.problems,
        wrongOnce: play.wrongOnce,
        firstTry: play.firstTryThisRound,
        keyOf: shopKey,
        isValidKey: (k) => parseShopKey(k) !== null,
        mistakeTagOf: mistakeTagForShop,
      })
    }
  }

  function flushShopMove() {
    const play = state.shop
    if (!play?.moving) {
      shopTimer.clear()
      return
    }
    shopTimer.clear()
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
    shopTimer.clear()
    state.shop = createShopPlay(
      makeShopRound(rng, ROUND_SIZE, state.shopFilter, missedFor('shop'), difficultyFor('shop')),
    )
    state.stickers.shop = ''
    cancelSpeech()
    state.view = 'shop'
    persistAll()
  }

  function openShop() {
    state.albumOpen = false
    ctx.flushAllMoves()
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

  function anotherShop() {
    if (state.view !== 'shopComplete') return
    state.albumOpen = false
    startShop()
  }

  function applyShopFilter(filter: ShopFilter) {
    if (filter === state.shopFilter && state.shop && !state.shop.settled) return
    state.shopFilter = filter
    sound.play('tap')
    startShop()
  }

  function withShop(action: (play: ShopPlay) => void) {
    const play = state.shop
    if (!play || state.view !== 'shop' || play.settled) return
    action(play)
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
        shopTimer.queue(SHOP_CHEER_MS, () => {
          const current = state.shop
          if (!current?.moving) return
          const next = arriveShopNext(current)
          if (next === 'done') finishShop()
          else persistAll()
        })
        return
      }
      sound.play('wrong')
      shopTimer.queue(SHOP_HOLD_MS, () => {
        const current = state.shop
        if (!current?.moving) return
        restoreShop(current)
        persistAll()
      })
    })
  }

  // --- Grid ---
  function finishGrid() {
    const play = state.grid
    if (!play || !play.settled || play.accounted) return
    play.accounted = true
    const { id, unlocked, stickerCounts } = awardSticker()
    state.stickers.grid = id
    state.view = 'gridComplete'
    const ok = persistAll({
      ...state.stats,
      gridRoundsCompleted: (state.stats.gridRoundsCompleted ?? 0) + 1,
      gridFirstTryCorrect: (state.stats.gridFirstTryCorrect ?? 0) + play.firstTryThisRound,
      gridHintCount: (state.stats.gridHintCount ?? 0) + play.hintThisRound,
      unlockedStickers: unlocked,
      stickerCounts,
    })
    if (ok) {
      recordLearning({
        kind: 'grid',
        problems: play.problems,
        wrongOnce: play.wrongOnce,
        firstTry: play.firstTryThisRound,
        keyOf: gridKey,
        isValidKey: (k) => parseGridKey(k) !== null,
        mistakeTagOf: mistakeTagForGrid,
      })
    }
  }

  function flushGridMove() {
    const play = state.grid
    if (!play?.moving) {
      gridTimer.clear()
      return
    }
    gridTimer.clear()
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
    gridTimer.clear()
    state.grid = createGridPlay(makeGridRound(rng, ROUND_SIZE, missedFor('grid'), difficultyFor('grid')))
    state.stickers.grid = ''
    cancelSpeech()
    state.view = 'grid'
    persistAll()
  }

  function openGrid() {
    state.albumOpen = false
    ctx.flushAllMoves()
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

  function anotherGrid() {
    if (state.view !== 'gridComplete') return
    state.albumOpen = false
    startGrid()
  }

  function withGrid(action: (play: GridPlay) => void) {
    const play = state.grid
    if (!play || state.view !== 'grid' || play.settled) return
    action(play)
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
        gridTimer.queue(GRID_CHEER_MS, () => {
          const current = state.grid
          if (!current?.moving) return
          const next = arriveGridNext(current)
          if (next === 'done') finishGrid()
          else persistAll()
        })
        return
      }
      sound.play('wrong')
      gridTimer.queue(GRID_SHAKE_MS, () => {
        const current = state.grid
        if (!current?.moving) return
        restoreGrid(current)
        persistAll()
      })
    })
  }

  function settlePending() {
    if (state.squirrel?.settled && !state.squirrel.accounted) finishSquirrel()
    if (state.tenbox?.settled && !state.tenbox.accounted) finishTenbox()
    if (state.clock?.settled && !state.clock.accounted) finishClock()
    if (state.digital?.settled && !state.digital.accounted) finishDigital()
    if (state.shop?.settled && !state.shop.accounted) finishShop()
    if (state.grid?.settled && !state.grid.accounted) finishGrid()
  }

  function flushAll() {
    flushSquirrelMove()
    flushTenboxMove()
    flushClockMove()
    flushDigitalMove()
    flushShopMove()
    flushGridMove()
  }

  function clearAllTimers() {
    squirrelTimer.clear()
    tenboxTimer.clear()
    clockTimer.clear()
    digitalTimer.clear()
    shopTimer.clear()
    gridTimer.clear()
  }

  function resetOnModeChange() {
    squirrelTimer.clear()
    if (state.squirrel) {
      state.squirrel = createSquirrelPlay(
        makeSquirrelRound(state.mode, rng, ROUND_SIZE, missedFor('squirrel'), difficultyFor('squirrel')),
      )
      state.stickers.squirrel = ''
    }
    tenboxTimer.clear()
    if (state.tenbox) {
      state.tenbox = createTenboxPlay(
        makeTenboxRound(state.mode, rng, ROUND_SIZE, missedFor('tenbox'), difficultyFor('tenbox')),
      )
      state.stickers.tenbox = ''
    }
  }

  return {
    settlePending,
    flushAll,
    clearAllTimers,
    resetOnModeChange,
    openSquirrel,
    anotherSquirrel,
    applySquirrelMode,
    squirrelTapDigit,
    squirrelTapDelete,
    squirrelTapConfirm,
    squirrelToggleHint,
    squirrelSpeak,
    flushSquirrelMove,
    openTenbox,
    anotherTenbox,
    applyTenboxMode,
    tenboxTapDigit,
    tenboxTapDelete,
    tenboxTapConfirm,
    tenboxToggleHint,
    flushTenboxMove,
    openClock,
    anotherClock,
    applyClockFilter,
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
    applyShopFilter,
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
  }
}
