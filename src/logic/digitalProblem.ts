import { ROUND_SIZE, shuffle } from './makeProblem'

export type DigitalTime = {
  hour: number // 1..12
  minute: number // 0..59
}

export type DigitalProblem = {
  target: DigitalTime
  choices: DigitalTime[] // 4 distinct choices including target
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

export function digitalKey(t: DigitalTime): string {
  return `${pad2(t.hour)}:${pad2(t.minute)}`
}

export function formatDigitalHour(t: DigitalTime): string {
  return pad2(t.hour)
}

export function formatDigitalMinute(t: DigitalTime): string {
  return pad2(t.minute)
}

export function formatDigitalChinese(t: DigitalTime): string {
  if (t.minute === 0) return `${t.hour}点整`
  if (t.minute === 30) return `${t.hour}点半`
  if (t.minute < 10) return `${t.hour}点零${t.minute}分`
  return `${t.hour}点${t.minute}分`
}

export function formatDigitalSub(t: DigitalTime): string {
  if (t.minute === 30) return `${t.hour}点30分`
  if (t.minute === 0) return '整点'
  return ''
}

export function isDigitalTime(raw: unknown): raw is DigitalTime {
  if (!raw || typeof raw !== 'object') return false
  const rec = raw as Record<string, unknown>
  return (
    typeof rec.hour === 'number' &&
    Number.isInteger(rec.hour) &&
    rec.hour >= 1 &&
    rec.hour <= 12 &&
    typeof rec.minute === 'number' &&
    Number.isInteger(rec.minute) &&
    rec.minute >= 0 &&
    rec.minute <= 59
  )
}

export function isDigitalProblem(raw: unknown): raw is DigitalProblem {
  if (!raw || typeof raw !== 'object') return false
  const rec = raw as Record<string, unknown>
  if (!isDigitalTime(rec.target)) return false
  if (!Array.isArray(rec.choices) || rec.choices.length !== 4) return false
  const keys = new Set<string>()
  for (const item of rec.choices) {
    if (!isDigitalTime(item)) return false
    const k = digitalKey(item)
    if (keys.has(k)) return false
    keys.add(k)
  }
  return keys.has(digitalKey(rec.target))
}

function wrapHour(h: number): number {
  const m = (((h - 1) % 12) + 12) % 12
  return m + 1
}

function makeChoices(target: DigitalTime, rng: () => number): DigitalTime[] {
  const seen = new Set<string>([digitalKey(target)])
  const out: DigitalTime[] = [{ ...target }]
  const candidates: DigitalTime[] = []

  // 1. 针对不同分钟特征构造贴近儿童真实误区的干扰项
  if (target.minute === 0) {
    candidates.push(
      { hour: target.hour, minute: 30 },
      { hour: target.hour, minute: 5 },
      { hour: wrapHour(target.hour + 1), minute: 0 },
      { hour: wrapHour(target.hour - 1), minute: 0 },
    )
  } else if (target.minute === 30) {
    candidates.push(
      { hour: target.hour, minute: 0 },
      { hour: target.hour, minute: 3 },
      { hour: wrapHour(target.hour + 1), minute: 30 },
      { hour: wrapHour(target.hour - 1), minute: 30 },
      { hour: target.hour, minute: 15 },
    )
  } else if (target.minute < 10) {
    // 前导零陷阱：如 09:05 vs 9点50分 / 5点零9分
    candidates.push({ hour: target.hour, minute: target.minute * 10 })
    if (target.minute >= 1 && target.minute <= 12 && target.minute !== target.hour) {
      candidates.push({ hour: target.minute, minute: target.hour })
    }
    candidates.push(
      { hour: target.hour, minute: 0 },
      { hour: wrapHour(target.hour + 1), minute: target.minute },
      { hour: wrapHour(target.hour - 1), minute: target.minute },
    )
  } else {
    // 10/15/20/40/45/50 等常见刻度分钟
    if (target.minute % 10 === 0 && target.minute / 10 < 10) {
      candidates.push({ hour: target.hour, minute: target.minute / 10 })
    }
    if (target.minute === 15) {
      candidates.push({ hour: target.hour, minute: 45 }, { hour: target.hour, minute: 51 })
    } else if (target.minute === 45) {
      candidates.push({ hour: target.hour, minute: 15 }, { hour: target.hour, minute: 54 })
    } else {
      candidates.push({ hour: target.hour, minute: 30 })
    }
    candidates.push(
      { hour: wrapHour(target.hour + 1), minute: target.minute },
      { hour: wrapHour(target.hour - 1), minute: target.minute },
      { hour: target.hour, minute: 0 },
    )
  }

  for (const cand of shuffle(candidates, rng)) {
    if (out.length >= 4) break
    if (!isDigitalTime(cand)) continue
    const k = digitalKey(cand)
    if (seen.has(k)) continue
    seen.add(k)
    out.push(cand)
  }

  for (let h = 1; h <= 12 && out.length < 4; h += 1) {
    const cand: DigitalTime = { hour: h, minute: target.minute }
    const k = digitalKey(cand)
    if (!seen.has(k)) {
      seen.add(k)
      out.push(cand)
    }
  }

  return shuffle(out, rng)
}

/**
 * 生成一局 10 题「⏱️ 电子表」：
 * - 3 道整点（:00）
 * - 3 道半点（:30）
 * - 2 道前导零分钟（:05，检验 05 与 50、时与分）
 * - 2 道一刻/三刻/整十分（:10/:15/:20/:40/:45/:50）
 */
export function makeDigitalRound(
  rng: () => number = Math.random,
  count = ROUND_SIZE,
): DigitalProblem[] {
  const hours = shuffle(
    Array.from({ length: 12 }, (_, idx) => idx + 1),
    rng,
  )
  const leadingZeroHours = shuffle(
    hours.filter((h) => h !== 5),
    rng,
  )
  const quarterPool = shuffle([15, 45, 20, 40, 10, 50], rng)
  const extraHours = shuffle(
    Array.from({ length: 12 }, (_, idx) => idx + 1),
    rng,
  )

  const targets: DigitalTime[] = []
  const used = new Set<string>()
  const pushUnique = (t: DigitalTime) => {
    const k = digitalKey(t)
    if (used.has(k)) return false
    used.add(k)
    targets.push(t)
    return true
  }

  // 3 道整点
  for (const h of hours) {
    if (targets.length >= Math.min(3, count)) break
    pushUnique({ hour: h, minute: 0 })
  }
  // 3 道半点
  for (const h of shuffle(hours, rng)) {
    if (targets.length >= Math.min(6, count)) break
    pushUnique({ hour: h, minute: 30 })
  }
  // 2 道前导零分钟 (:05)
  for (const h of leadingZeroHours) {
    if (targets.length >= Math.min(8, count)) break
    pushUnique({ hour: h, minute: 5 })
  }
  // 2 道常见刻度分 (:15 / :45 / :20 / :40 / :10 / :50)
  for (let i = 0; i < extraHours.length && targets.length < count; i += 1) {
    const h = extraHours[i]!
    const m = quarterPool[i % quarterPool.length]!
    pushUnique({ hour: h, minute: m })
  }

  return shuffle(targets, rng).map((target) => ({
    target,
    choices: makeChoices(target, rng),
  }))
}
