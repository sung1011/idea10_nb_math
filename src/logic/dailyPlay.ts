// 护眼：家长可设每日轮数提醒。今日计数单独存一个键，跨天自动清零，不进主存档。

import type { StorageLike } from '../storage/appStorage'

export const DAILY_KEY = 'idea10Nb.daily'
export const DAILY_LIMIT_CHOICES = [3, 5, 8, 10] as const
export type DailyLimit = (typeof DAILY_LIMIT_CHOICES)[number]

export type DailyPlay = {
  date: string
  rounds: number
  /** 家长今天已解锁「再玩一会儿」，当天不再提醒 */
  unlocked: boolean
}

export function isDailyLimit(value: unknown): value is DailyLimit {
  return typeof value === 'number' && (DAILY_LIMIT_CHOICES as readonly number[]).includes(value)
}

/** 本地日期 YYYY-MM-DD（按设备时区，孩子的「今天」） */
export function localDateKey(ms: number): string {
  const d = new Date(ms)
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mm}-${dd}`
}

export function emptyDaily(date: string): DailyPlay {
  return { date, rounds: 0, unlocked: false }
}

export function readDaily(storage: StorageLike, date: string): DailyPlay {
  try {
    const raw = storage.getItem(DAILY_KEY)
    if (!raw) return emptyDaily(date)
    const rec = JSON.parse(raw) as Partial<DailyPlay> | null
    if (!rec || rec.date !== date) return emptyDaily(date)
    const rounds =
      typeof rec.rounds === 'number' &&
      Number.isInteger(rec.rounds) &&
      rec.rounds >= 0 &&
      rec.rounds < 100_000
        ? rec.rounds
        : 0
    return { date, rounds, unlocked: rec.unlocked === true }
  } catch {
    return emptyDaily(date)
  }
}

export function writeDaily(storage: StorageLike, daily: DailyPlay): void {
  try {
    storage.setItem(DAILY_KEY, JSON.stringify(daily))
  } catch {
    // 写不进去只影响提醒，不打扰孩子
  }
}

export function clearDaily(storage: StorageLike): void {
  try {
    storage.removeItem(DAILY_KEY)
  } catch {
    // ignore
  }
}

export function shouldRemindRest(daily: DailyPlay, limit: number | undefined): boolean {
  return isDailyLimit(limit) && !daily.unlocked && daily.rounds >= limit
}

export function restMessage(rounds: number): string {
  return `今天已经玩了${rounds}轮啦，眨眨眼，看看远处，休息一下吧！`
}
