import type { DifficultyLevel } from '../logic/makeProblem'
import type { PlayKind } from '../logic/playKind'
import type { SoundPlayer } from '../logic/soundEffects'
import type { StickerCounts, StickerId } from '../logic/stickerPool'
import type { SaveData } from '../storage/appStorage'
import type { AppState } from './sessionSnapshot'

export type DelayFn = (fn: () => void, ms: number) => number
export type CancelDelayFn = (id: number) => void

export type TimerSlot = {
  clear(): void
  queue(ms: number, fn: () => void): void
}

export function createTimerSlot(delay: DelayFn, cancelDelay: CancelDelayFn): TimerSlot {
  let id = 0
  return {
    clear() {
      if (id) {
        cancelDelay(id)
        id = 0
      }
    },
    queue(ms: number, fn: () => void) {
      if (id) {
        cancelDelay(id)
        id = 0
      }
      id = delay(() => {
        id = 0
        fn()
      }, ms)
    },
  }
}

export type AwardResult = {
  id: StickerId
  unlocked: StickerId[]
  stickerCounts: StickerCounts
}

export type RecordRoundLearningInput<T> = {
  kind: PlayKind
  problems: readonly T[]
  wrongOnce: readonly boolean[]
  firstTry: number
  keyOf: (problem: T) => string
  isValidKey?: (key: string) => boolean
  mistakeTagOf: (problem: T) => string
  updateMissedInStore?: boolean
}

export type SessionContext = {
  state: AppState
  rng: () => number
  delay: DelayFn
  cancelDelay: CancelDelayFn
  reducedMotion: () => boolean
  sound: SoundPlayer
  sayChinese: (text: string) => void
  cancelSpeech: () => void
  persistAll: (nextStats?: SaveData) => boolean
  awardSticker: () => AwardResult
  missedFor: (kind: PlayKind) => readonly string[]
  difficultyFor: (kind: PlayKind) => DifficultyLevel
  recordLearning: <T>(input: RecordRoundLearningInput<T>) => void
  flushAllMoves: () => void
}
