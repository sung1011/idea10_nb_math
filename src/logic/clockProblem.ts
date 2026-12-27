import {
  DEFAULT_DIFFICULTY,
  ROUND_SIZE,
  shuffle,
  type DifficultyLevel,
} from './makeProblem'

export type ClockTime = {
  hour: number // 1..12
  minute: 0 | 30
}

export type ClockProblem = {
  target: ClockTime
  choices: ClockTime[] // 4 distinct choices including target
}

export function clockKey(t: ClockTime): string {
  return `${t.hour}:${t.minute === 0 ? '00' : '30'}`
}

export function parseClockKey(key: string): ClockTime | null {
  const m = /^(\d{1,2}):(00|30)$/.exec(key)
  if (!m) return null
  const hour = Number(m[1])
  const minute = m[2] === '00' ? (0 as const) : (30 as const)
  const t: ClockTime = { hour, minute }
  return isClockTime(t) ? t : null
}

export function formatClockDigital(t: ClockTime): string {
  return `${t.hour}:${t.minute === 0 ? '00' : '30'}`
}

export function formatClockChinese(t: ClockTime): string {
  return t.minute === 0 ? `${t.hour}点` : `${t.hour}点半`
}

export function isClockTime(raw: unknown): raw is ClockTime {
  if (!raw || typeof raw !== 'object') return false
  const rec = raw as Record<string, unknown>
  return (
    typeof rec.hour === 'number' &&
    Number.isInteger(rec.hour) &&
    rec.hour >= 1 &&
    rec.hour <= 12 &&
    (rec.minute === 0 || rec.minute === 30)
  )
}

export function isClockProblem(raw: unknown): raw is ClockProblem {
  if (!raw || typeof raw !== 'object') return false
  const rec = raw as Record<string, unknown>
  if (!isClockTime(rec.target)) return false
  if (!Array.isArray(rec.choices) || rec.choices.length !== 4) return false
  const keys = new Set<string>()
  for (const item of rec.choices) {
    if (!isClockTime(item)) return false
    const k = clockKey(item)
    if (keys.has(k)) return false
    keys.add(k)
  }
  return keys.has(clockKey(rec.target))
}

function wrapHour(h: number): number {
  const m = ((h - 1) % 12 + 12) % 12
  return m + 1
}

function makeChoices(
  target: ClockTime,
  rng: () => number,
  difficulty: DifficultyLevel = DEFAULT_DIFFICULTY,
): ClockTime[] {
  const seen = new Set<string>([clockKey(target)])
  const out: ClockTime[] = [{ ...target }]
  const tight: ClockTime[] = [
    // 同小时整点/半点互换（检验分针看没看准）
    { hour: target.hour, minute: target.minute === 0 ? 30 : 0 },
    // 下一小时同分钟（检验半点时针在两数之间不看成后一个数）
    { hour: wrapHour(target.hour + 1), minute: target.minute },
    // 上一小时同分钟
    { hour: wrapHour(target.hour - 1), minute: target.minute },
  ]
  const broad: ClockTime[] = [
    { hour: wrapHour(target.hour + 3), minute: target.minute },
    { hour: wrapHour(target.hour + 5), minute: target.minute },
    { hour: wrapHour(target.hour + 1), minute: target.minute === 0 ? 30 : 0 },
    { hour: 12, minute: target.minute === 0 ? 30 : 0 },
    { hour: 6, minute: 0 },
  ]
  const candidates =
    difficulty === 3
      ? [...tight, ...shuffle(broad, rng)]
      : difficulty === 1
        ? [...shuffle(broad, rng), ...shuffle(tight, rng)]
        : shuffle([...tight, ...broad.slice(2)], rng)

  for (const cand of candidates) {
    if (out.length >= 4) break
    const k = clockKey(cand)
    if (seen.has(k)) continue
    seen.add(k)
    out.push(cand)
  }
  for (let h = 1; h <= 12 && out.length < 4; h += 1) {
    const cand: ClockTime = { hour: h, minute: target.minute }
    const k = clockKey(cand)
    if (!seen.has(k)) {
      seen.add(k)
      out.push(cand)
    }
  }
  return shuffle(out, rng)
}

export type ClockFilter = 'mix' | 'whole' | 'half'

/**
 * 生成一局 10 题「🕰️ 小闹钟」：
 * - mix: 默认 5 道整点 + 5 道半点（基础偏整点，进阶偏半点）
 * - whole: 全部整点
 * - half: 全部半点
 */
export function makeClockRound(
  rng: () => number = Math.random,
  count = ROUND_SIZE,
  filter: ClockFilter = 'mix',
  missedKeys: readonly string[] = [],
  difficulty: DifficultyLevel = DEFAULT_DIFFICULTY,
): ClockProblem[] {
  const seen = new Set<string>()
  const picked: ClockTime[] = []
  const seedCap = Math.min(3, Math.max(1, count - 2))

  for (const raw of missedKeys) {
    if (picked.length >= seedCap) break
    const parsed = parseClockKey(raw)
    if (!parsed) continue
    if (filter === 'whole' && parsed.minute !== 0) continue
    if (filter === 'half' && parsed.minute !== 30) continue
    const k = clockKey(parsed)
    if (seen.has(k)) continue
    seen.add(k)
    picked.push(parsed)
  }

  const wholeHours = shuffle(
    Array.from({ length: 12 }, (_, idx) => ({ hour: idx + 1, minute: 0 as const })),
    rng,
  ).filter((t) => !seen.has(clockKey(t)))
  const halfHours = shuffle(
    Array.from({ length: 12 }, (_, idx) => ({ hour: idx + 1, minute: 30 as const })),
    rng,
  ).filter((t) => !seen.has(clockKey(t)))

  const pushFrom = (pool: ClockTime[], limit: number) => {
    for (const t of pool) {
      if (picked.length >= count || limit <= 0) break
      const k = clockKey(t)
      if (seen.has(k)) continue
      seen.add(k)
      picked.push(t)
      limit -= 1
    }
  }

  if (filter === 'whole') {
    pushFrom(wholeHours, count - picked.length)
  } else if (filter === 'half') {
    pushFrom(halfHours, count - picked.length)
  } else {
    const targetWhole =
      difficulty === 1
        ? Math.min(count, Math.ceil(count * 0.7))
        : difficulty === 3
          ? Math.max(2, Math.floor(count * 0.3))
          : Math.ceil(count / 2)
    const needWhole = Math.max(0, targetWhole - picked.filter((t) => t.minute === 0).length)
    pushFrom(wholeHours, needWhole)
    pushFrom(halfHours, count - picked.length)
    if (picked.length < count) pushFrom(wholeHours, count - picked.length)
  }

  return shuffle(picked.slice(0, count), rng).map((target) => ({
    target,
    choices: makeChoices(target, rng, difficulty),
  }))
}
