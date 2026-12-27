// 学习引擎：全玩法错题重出池、自适应难度状态机、近 7 天学习日志与家长报告汇总。
// 单独存储在 idea10Nb.learning，不改动主存档 idea10Nb.v1 结构；重置数据时一并清空。

import type { StorageLike } from '../storage/appStorage'
import type { ClockProblem } from './clockProblem'
import type { CrocProblem } from './crocProblem'
import { localDateKey } from './dailyPlay'
import type { DigitalProblem } from './digitalProblem'
import type { GridProblem } from './gridProblem'
import {
  DEFAULT_DIFFICULTY,
  MISSED_POOL_LIMIT,
  type DifficultyLevel,
  type Problem,
} from './makeProblem'
import { isPlayKind, PLAY_OPTIONS, type PlayKind } from './playKind'
import type { ShopProblem } from './shopProblem'
import type { SquirrelProblem } from './squirrelProblem'
import type { TenboxProblem } from './tenboxProblem'
import type { TrainProblem } from './trainProblem'

export { DEFAULT_DIFFICULTY, type DifficultyLevel }
export const LEARNING_KEY = 'idea10Nb.learning'
export const REPORT_WINDOW_DAYS = 7
export const MISSED_PER_ROUND_CAP = 3

export const DIFFICULTY_LABEL: Record<DifficultyLevel, string> = {
  1: '基础',
  2: '标准',
  3: '进阶',
}

/** 连续首次答对 8 题自动加难；连续出错 3 题自动退回一档（每轮最多调整 1 档） */
export const ADAPTIVE_UP_STREAK = 8
export const ADAPTIVE_DOWN_STREAK = 3

export type AdaptiveState = {
  level: DifficultyLevel
  upStreak: number
  downStreak: number
}

export type PlayDayStat = {
  rounds: number
  questions: number
  firstTry: number
  mistakes: Record<string, number>
}

export type DailyLearningBucket = {
  date: string
  byPlay: Partial<Record<PlayKind, PlayDayStat>>
}

export type LearningStore = {
  version: 1
  missed: Partial<Record<PlayKind, string[]>>
  adaptive: Partial<Record<PlayKind, AdaptiveState>>
  days: DailyLearningBucket[]
}

export type PlayReportRow = {
  kind: PlayKind
  emoji: string
  title: string
  label: string
  rounds: number
  questions: number
  firstTry: number
  accuracy: number
  level: DifficultyLevel
  levelLabel: string
  topMistake: string
  topMistakeCount: number
  missedCount: number
}

export type LearningReport = {
  windowDays: number
  totalRounds: number
  totalQuestions: number
  totalFirstTry: number
  accuracy: number | null
  activeDays: number
  pendingMissedTotal: number
  topMistakes: Array<{ tag: string; count: number }>
  plays: PlayReportRow[]
}

export function defaultAdaptive(): AdaptiveState {
  return { level: DEFAULT_DIFFICULTY, upStreak: 0, downStreak: 0 }
}

export function isDifficultyLevel(raw: unknown): raw is DifficultyLevel {
  return raw === 1 || raw === 2 || raw === 3
}

/**
 * 根据本轮逐题 wrongOnce 序列推进自适应状态：
 * - 首次答对（false）：upStreak + 1，downStreak 清零；满 8 连对且未升过档则升一档（最高 3）
 * - 答错（true）：downStreak + 1，upStreak 清零；满 3 连错且未降过档则降一档（最低 1）
 * - 每轮最多升降 1 档，避免跨级跳跃
 */
export function stepAdaptive(current: AdaptiveState, wrongOnce: readonly boolean[]): AdaptiveState {
  let level: DifficultyLevel = isDifficultyLevel(current.level) ? current.level : DEFAULT_DIFFICULTY
  let upStreak = Math.max(0, Math.floor(current.upStreak))
  let downStreak = Math.max(0, Math.floor(current.downStreak))
  let changed = false

  for (const wrong of wrongOnce) {
    if (wrong) {
      downStreak += 1
      upStreak = 0
      if (!changed && downStreak >= ADAPTIVE_DOWN_STREAK && level > 1) {
        level = (level - 1) as DifficultyLevel
        downStreak = 0
        changed = true
      }
    } else {
      upStreak += 1
      downStreak = 0
      if (!changed && upStreak >= ADAPTIVE_UP_STREAK && level < 3) {
        level = (level + 1) as DifficultyLevel
        upStreak = 0
        changed = true
      }
    }
  }

  return { level, upStreak, downStreak }
}

/** 通用错题池更新：答错移至队首，首次答对从池中移除，最多保留 limit 条 */
export function updateKeyPool<T>(
  existing: readonly string[],
  problems: readonly T[],
  wrongOnce: readonly boolean[],
  keyOf: (problem: T) => string,
  isValidKey: (key: string) => boolean = () => true,
  limit = MISSED_POOL_LIMIT,
): string[] {
  const next: string[] = []
  const seen = new Set<string>()
  for (const raw of existing) {
    if (typeof raw !== 'string' || !raw || !isValidKey(raw) || seen.has(raw)) continue
    seen.add(raw)
    next.push(raw)
  }
  for (let i = 0; i < problems.length; i += 1) {
    const problem = problems[i]
    if (problem === undefined) continue
    const key = keyOf(problem)
    if (!key) continue
    const idx = next.indexOf(key)
    if (wrongOnce[i]) {
      if (idx >= 0) next.splice(idx, 1)
      next.unshift(key)
    } else if (idx >= 0) {
      next.splice(idx, 1)
    }
  }
  return next.slice(0, limit)
}

// ── 各玩法错题题型归类（供家长近 7 天学习报告展示） ──

export function mistakeTagForMath(problem: Problem): string {
  if (problem.a === 0 || problem.b === 0 || problem.answer === 0) return '含 0 运算'
  if (problem.op === '+') {
    if (problem.answer > 10 && (problem.a % 10) + (problem.b % 10) >= 10) return '进位加法'
    if (problem.answer > 10) return '大数加法'
    return '10以内加法'
  }
  if (problem.a > 10 && (problem.a % 10) < (problem.b % 10)) return '退位减法'
  if (problem.a > 10) return '大数减法'
  return '10以内减法'
}

export function mistakeTagForTrain(problem: TrainProblem): string {
  return problem.target === 10 ? '凑 10 分合' : '10以内分合'
}

export function mistakeTagForCroc(problem: CrocProblem): string {
  if (problem.left.kind === 'expr' && problem.right.kind === 'expr') return '双算式比大小'
  if (problem.answer === '=') return '相等判断'
  return '算式比大小'
}

export function mistakeTagForSquirrel(problem: SquirrelProblem): string {
  if (problem.op1 === '+' && problem.op2 === '+') return '连加两步'
  if (problem.op1 === '-' && problem.op2 === '-') return '连减两步'
  return '加减混合两步'
}

export function mistakeTagForTenbox(problem: TenboxProblem): string {
  return problem.op === '+' ? '凑十进位加' : '破十退位减'
}

export function mistakeTagForClock(problem: ClockProblem): string {
  return problem.target.minute === 0 ? '认整点' : '认半点'
}

export function mistakeTagForDigital(problem: DigitalProblem): string {
  if (problem.target.minute === 0) return '电子表整点'
  if (problem.target.minute === 30) return '电子表半点'
  if (problem.target.minute < 10) return '前导零分钟'
  return '刻钟与整十分'
}

export function mistakeTagForShop(problem: ShopProblem): string {
  if (problem.kind === 'pay') return '凑硬币付钱'
  return problem.paid >= 20 ? '20元找零' : '10元找零'
}

export function mistakeTagForGrid(problem: GridProblem): string {
  if (problem.kind === 'cross') {
    return problem.missing === 'top' || problem.missing === 'bottom' ? '百数表上下±10' : '百数表左右±1'
  }
  return problem.step < 0 ? '倒数找规律' : '顺数找规律'
}

// ── 近 7 天日期窗口 & 持久化 ──

export function recentDateKeys(nowMs: number, windowDays = REPORT_WINDOW_DAYS): Set<string> {
  const keys = new Set<string>()
  const base = new Date(nowMs)
  base.setHours(12, 0, 0, 0)
  for (let offset = 0; offset < windowDays; offset += 1) {
    const d = new Date(base.getTime())
    d.setDate(base.getDate() - offset)
    keys.add(localDateKey(d.getTime()))
  }
  return keys
}

export function emptyLearning(): LearningStore {
  return { version: 1, missed: {}, adaptive: {}, days: [] }
}

function nonNegInt(raw: unknown, max = 1_000_000): number | null {
  if (typeof raw !== 'number' || !Number.isInteger(raw) || raw < 0 || raw > max) return null
  return raw
}

function parsePlayDayStat(raw: unknown): PlayDayStat | null {
  if (!raw || typeof raw !== 'object') return null
  const rec = raw as Record<string, unknown>
  const rounds = nonNegInt(rec.rounds)
  const questions = nonNegInt(rec.questions)
  const firstTry = nonNegInt(rec.firstTry)
  if (rounds == null || questions == null || firstTry == null) return null
  const mistakes: Record<string, number> = {}
  if (rec.mistakes && typeof rec.mistakes === 'object') {
    for (const [tag, count] of Object.entries(rec.mistakes as Record<string, unknown>)) {
      const n = nonNegInt(count)
      if (tag && tag.length <= 24 && n && n > 0) mistakes[tag] = n
    }
  }
  return { rounds, questions, firstTry: Math.min(firstTry, questions), mistakes }
}

export function parseLearning(raw: unknown, nowMs: number): LearningStore {
  if (!raw || typeof raw !== 'object') return emptyLearning()
  const rec = raw as Record<string, unknown>
  if (rec.version !== 1) return emptyLearning()

  const missed: Partial<Record<PlayKind, string[]>> = {}
  if (rec.missed && typeof rec.missed === 'object') {
    for (const [k, list] of Object.entries(rec.missed as Record<string, unknown>)) {
      if (!isPlayKind(k) || !Array.isArray(list)) continue
      const clean: string[] = []
      const seen = new Set<string>()
      for (const item of list) {
        if (typeof item !== 'string' || !item || item.length > 64 || seen.has(item)) continue
        seen.add(item)
        clean.push(item)
        if (clean.length >= MISSED_POOL_LIMIT) break
      }
      if (clean.length > 0) missed[k] = clean
    }
  }

  const adaptive: Partial<Record<PlayKind, AdaptiveState>> = {}
  if (rec.adaptive && typeof rec.adaptive === 'object') {
    for (const [k, item] of Object.entries(rec.adaptive as Record<string, unknown>)) {
      if (!isPlayKind(k) || !item || typeof item !== 'object') continue
      const a = item as Record<string, unknown>
      if (!isDifficultyLevel(a.level)) continue
      const upStreak = nonNegInt(a.upStreak, 1000) ?? 0
      const downStreak = nonNegInt(a.downStreak, 1000) ?? 0
      adaptive[k] = { level: a.level, upStreak, downStreak }
    }
  }

  const validDates = recentDateKeys(nowMs)
  const days: DailyLearningBucket[] = []
  const seenDates = new Set<string>()
  if (Array.isArray(rec.days)) {
    for (const entry of rec.days) {
      if (!entry || typeof entry !== 'object') continue
      const d = entry as Record<string, unknown>
      if (typeof d.date !== 'string' || !validDates.has(d.date) || seenDates.has(d.date)) continue
      if (!d.byPlay || typeof d.byPlay !== 'object') continue
      const byPlay: Partial<Record<PlayKind, PlayDayStat>> = {}
      for (const [pk, stat] of Object.entries(d.byPlay as Record<string, unknown>)) {
        if (!isPlayKind(pk)) continue
        const parsed = parsePlayDayStat(stat)
        if (parsed && parsed.rounds > 0) byPlay[pk] = parsed
      }
      if (Object.keys(byPlay).length > 0) {
        seenDates.add(d.date)
        days.push({ date: d.date, byPlay })
      }
    }
  }
  days.sort((a, b) => a.date.localeCompare(b.date))

  return { version: 1, missed, adaptive, days }
}

export function readLearning(storage: StorageLike, nowMs: number): LearningStore {
  try {
    const raw = storage.getItem(LEARNING_KEY)
    if (!raw) return emptyLearning()
    return parseLearning(JSON.parse(raw) as unknown, nowMs)
  } catch {
    return emptyLearning()
  }
}

export function writeLearning(storage: StorageLike, store: LearningStore): void {
  try {
    storage.setItem(LEARNING_KEY, JSON.stringify(store))
  } catch {
    // 写入失败不影响孩子继续练习
  }
}

export function clearLearning(storage: StorageLike): void {
  try {
    storage.removeItem(LEARNING_KEY)
  } catch {
    // ignore
  }
}

export function difficultyFor(
  store: LearningStore,
  kind: PlayKind,
  adaptiveEnabled: boolean,
): DifficultyLevel {
  if (!adaptiveEnabled) return DEFAULT_DIFFICULTY
  return store.adaptive[kind]?.level ?? DEFAULT_DIFFICULTY
}

export function missedFor(store: LearningStore, kind: PlayKind): readonly string[] {
  return store.missed[kind] ?? []
}

export function recordLearningRound(
  store: LearningStore,
  input: {
    kind: PlayKind
    nowMs: number
    questions: number
    firstTry: number
    wrongOnce: readonly boolean[]
    mistakeTags: readonly string[]
    nextMissed?: readonly string[]
    adaptiveEnabled: boolean
  },
): LearningStore {
  const today = localDateKey(input.nowMs)
  const validDates = recentDateKeys(input.nowMs)

  // 更新错题池
  const missed: Partial<Record<PlayKind, string[]>> = { ...store.missed }
  if (input.nextMissed !== undefined) {
    if (input.nextMissed.length > 0) missed[input.kind] = input.nextMissed.slice(0, MISSED_POOL_LIMIT)
    else delete missed[input.kind]
  }

  // 更新自适应难度
  const adaptive: Partial<Record<PlayKind, AdaptiveState>> = { ...store.adaptive }
  if (input.adaptiveEnabled) {
    const prev = adaptive[input.kind] ?? defaultAdaptive()
    adaptive[input.kind] = stepAdaptive(prev, input.wrongOnce)
  }

  // 更新近 7 天按日汇总
  const days = store.days
    .filter((bucket) => validDates.has(bucket.date))
    .map((bucket) => ({
      date: bucket.date,
      byPlay: { ...bucket.byPlay },
    }))
  let bucket = days.find((item) => item.date === today)
  if (!bucket) {
    bucket = { date: today, byPlay: {} }
    days.push(bucket)
  }
  const prevStat = bucket.byPlay[input.kind] ?? { rounds: 0, questions: 0, firstTry: 0, mistakes: {} }
  const nextMistakes: Record<string, number> = { ...prevStat.mistakes }
  for (const tag of input.mistakeTags) {
    if (!tag) continue
    nextMistakes[tag] = (nextMistakes[tag] ?? 0) + 1
  }
  bucket.byPlay[input.kind] = {
    rounds: prevStat.rounds + 1,
    questions: prevStat.questions + Math.max(0, input.questions),
    firstTry: prevStat.firstTry + Math.max(0, Math.min(input.firstTry, input.questions)),
    mistakes: nextMistakes,
  }
  days.sort((a, b) => a.date.localeCompare(b.date))

  return { version: 1, missed, adaptive, days }
}

/** 汇总近 7 天家长学习报告 */
export function buildLearningReport(
  store: LearningStore,
  nowMs: number,
  options: { practiceMissedCount?: number; adaptiveEnabled?: boolean } = {},
): LearningReport {
  const validDates = recentDateKeys(nowMs)
  const adaptiveEnabled = options.adaptiveEnabled !== false
  const activeDates = new Set<string>()
  const overallMistakes = new Map<string, number>()
  const perPlay = new Map<
    PlayKind,
    { rounds: number; questions: number; firstTry: number; mistakes: Map<string, number> }
  >()

  let totalRounds = 0
  let totalQuestions = 0
  let totalFirstTry = 0

  for (const bucket of store.days) {
    if (!validDates.has(bucket.date)) continue
    let dayHasRounds = false
    for (const [k, stat] of Object.entries(bucket.byPlay)) {
      if (!isPlayKind(k) || !stat || stat.rounds <= 0) continue
      dayHasRounds = true
      totalRounds += stat.rounds
      totalQuestions += stat.questions
      totalFirstTry += stat.firstTry
      let acc = perPlay.get(k)
      if (!acc) {
        acc = { rounds: 0, questions: 0, firstTry: 0, mistakes: new Map() }
        perPlay.set(k, acc)
      }
      acc.rounds += stat.rounds
      acc.questions += stat.questions
      acc.firstTry += stat.firstTry
      for (const [tag, count] of Object.entries(stat.mistakes)) {
        if (count <= 0) continue
        acc.mistakes.set(tag, (acc.mistakes.get(tag) ?? 0) + count)
        overallMistakes.set(tag, (overallMistakes.get(tag) ?? 0) + count)
      }
    }
    if (dayHasRounds) activeDates.add(bucket.date)
  }

  let pendingMissedTotal = options.practiceMissedCount ?? (store.missed.practice?.length ?? 0)
  for (const opt of PLAY_OPTIONS) {
    if (opt.id === 'practice') continue
    pendingMissedTotal += store.missed[opt.id]?.length ?? 0
  }

  const plays: PlayReportRow[] = []
  for (const opt of PLAY_OPTIONS) {
    const acc = perPlay.get(opt.id)
    if (!acc) continue
    let topMistake = ''
    let topMistakeCount = 0
    for (const [tag, count] of acc.mistakes.entries()) {
      if (count > topMistakeCount) {
        topMistake = tag
        topMistakeCount = count
      }
    }
    const level = difficultyFor(store, opt.id, adaptiveEnabled)
    const missedCount =
      opt.id === 'practice'
        ? (options.practiceMissedCount ?? store.missed.practice?.length ?? 0)
        : (store.missed[opt.id]?.length ?? 0)
    plays.push({
      kind: opt.id,
      emoji: opt.emoji,
      title: opt.title,
      label: opt.label,
      rounds: acc.rounds,
      questions: acc.questions,
      firstTry: acc.firstTry,
      accuracy: acc.questions > 0 ? Math.round((acc.firstTry / acc.questions) * 100) : 0,
      level,
      levelLabel: DIFFICULTY_LABEL[level],
      topMistake,
      topMistakeCount,
      missedCount,
    })
  }
  plays.sort((a, b) => b.rounds - a.rounds)

  const topMistakes = [...overallMistakes.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([tag, count]) => ({ tag, count }))

  return {
    windowDays: REPORT_WINDOW_DAYS,
    totalRounds,
    totalQuestions,
    totalFirstTry,
    accuracy: totalQuestions > 0 ? Math.round((totalFirstTry / totalQuestions) * 100) : null,
    activeDays: activeDates.size,
    pendingMissedTotal,
    topMistakes,
    plays,
  }
}
