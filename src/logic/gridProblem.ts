import { DEFAULT_DIFFICULTY, ROUND_SIZE, shuffle, type DifficultyLevel } from './makeProblem'

export type GridSlot = 'top' | 'left' | 'center' | 'right' | 'bottom'

export type GridCrossProblem = {
  kind: 'cross'
  /** 百数表中心格数字（个位 2..9，十位 1..8，保证上下左右均在 1..99 且不跨行） */
  center: number
  missing: GridSlot
  answer: number
}

export type GridSeqProblem = {
  kind: 'seq'
  /** 5 格等差数列，全部在 1..99 之间 */
  values: number[]
  step: number
  /** 挖空下标（3 或 4，保留前 3 项足够发现规律） */
  missingIndex: number
  answer: number
}

export type GridProblem = GridCrossProblem | GridSeqProblem

export function crossValueFor(center: number, slot: GridSlot): number {
  if (slot === 'top') return center - 10
  if (slot === 'bottom') return center + 10
  if (slot === 'left') return center - 1
  if (slot === 'right') return center + 1
  return center
}

function isGridSlot(raw: unknown): raw is GridSlot {
  return raw === 'top' || raw === 'left' || raw === 'center' || raw === 'right' || raw === 'bottom'
}

export function isGridProblem(raw: unknown): raw is GridProblem {
  if (!raw || typeof raw !== 'object') return false
  const rec = raw as Record<string, unknown>
  if (rec.kind === 'cross') {
    const { center, missing, answer } = rec
    if (typeof center !== 'number' || !Number.isInteger(center) || center < 12 || center > 89) {
      return false
    }
    const col = center % 10
    if (col < 2 || col > 9) return false
    if (!isGridSlot(missing)) return false
    if (typeof answer !== 'number' || !Number.isInteger(answer)) return false
    return answer === crossValueFor(center, missing) && answer >= 1 && answer <= 99
  }
  if (rec.kind === 'seq') {
    const { values, step, missingIndex, answer } = rec
    if (!Array.isArray(values) || values.length !== 5) return false
    if (typeof step !== 'number' || !Number.isInteger(step) || step === 0 || Math.abs(step) > 10) {
      return false
    }
    if (
      typeof missingIndex !== 'number' ||
      !Number.isInteger(missingIndex) ||
      missingIndex < 2 ||
      missingIndex > 4
    ) {
      return false
    }
    for (let i = 0; i < 5; i += 1) {
      const v = values[i]
      if (typeof v !== 'number' || !Number.isInteger(v) || v < 1 || v > 99) return false
      if (i > 0 && v !== (values[i - 1] as number) + step) return false
    }
    return answer === values[missingIndex]
  }
  return false
}

export function gridKey(p: GridProblem): string {
  if (p.kind === 'cross') return `cross:${p.center}:${p.missing}`
  return `seq:${p.step}:${p.values[0]}:${p.missingIndex}`
}

export function parseGridKey(key: string): GridProblem | null {
  const crossMatch = /^cross:(\d{2}):(top|left|center|right|bottom)$/.exec(key)
  if (crossMatch) {
    const center = Number(crossMatch[1])
    const missing = crossMatch[2] as GridSlot
    const problem: GridCrossProblem = {
      kind: 'cross',
      center,
      missing,
      answer: crossValueFor(center, missing),
    }
    return isGridProblem(problem) ? problem : null
  }
  const seqMatch = /^seq:(-?\d{1,2}):(\d{1,2}):(\d)$/.exec(key)
  if (seqMatch) {
    const step = Number(seqMatch[1])
    const start = Number(seqMatch[2])
    const missingIndex = Number(seqMatch[3])
    const values = Array.from({ length: 5 }, (_, idx) => start + idx * step)
    const problem: GridSeqProblem = {
      kind: 'seq',
      values,
      step,
      missingIndex,
      answer: values[missingIndex] ?? -1,
    }
    return isGridProblem(problem) ? problem : null
  }
  return null
}

function makeCrossPool(): GridCrossProblem[] {
  const slots: GridSlot[] = ['top', 'bottom', 'left', 'right', 'center']
  const out: GridCrossProblem[] = []
  for (let row = 1; row <= 8; row += 1) {
    for (let col = 2; col <= 9; col += 1) {
      const center = row * 10 + col
      for (const missing of slots) {
        out.push({
          kind: 'cross',
          center,
          missing,
          answer: crossValueFor(center, missing),
        })
      }
    }
  }
  return out
}

function makeSeqPool(): GridSeqProblem[] {
  const specs: Array<{ step: number; starts: number[] }> = [
    { step: 2, starts: [2, 4, 6, 8, 10, 12, 14, 20, 22, 30] },
    { step: 5, starts: [5, 10, 15, 20, 25, 30, 35, 40] },
    { step: 10, starts: [10, 12, 15, 18, 21, 24, 33, 45] },
    { step: -2, starts: [14, 16, 18, 20, 24, 28, 30] },
    { step: -5, starts: [25, 30, 35, 40, 45, 50] },
    { step: 3, starts: [3, 6, 9, 12, 15] },
  ]
  const out: GridSeqProblem[] = []
  for (const spec of specs) {
    for (const start of spec.starts) {
      const values = Array.from({ length: 5 }, (_, idx) => start + idx * spec.step)
      if (values.some((v) => v < 1 || v > 99)) continue
      for (const missingIndex of [3, 4]) {
        out.push({
          kind: 'seq',
          values,
          step: spec.step,
          missingIndex,
          answer: values[missingIndex]!,
        })
      }
    }
  }
  return out
}

const CROSS_POOL = makeCrossPool()
const SEQ_POOL = makeSeqPool()

/**
 * 生成一局 10 题「🧩 百数表」（默认 6 道十字格 + 4 道等差数列，答案均在 1..99）
 */
export function makeGridRound(
  rng: () => number = Math.random,
  count = ROUND_SIZE,
  missedKeys: readonly string[] = [],
  difficulty: DifficultyLevel = DEFAULT_DIFFICULTY,
): GridProblem[] {
  const seedCross: GridCrossProblem[] = []
  const seedSeq: GridSeqProblem[] = []
  const usedCenters = new Set<number>()
  const usedSeqKeys = new Set<string>()
  const seenKey = new Set<string>()
  const seedCap = Math.min(3, Math.max(1, count - 2))

  for (const raw of missedKeys) {
    if (seedCross.length + seedSeq.length >= seedCap) break
    const parsed = parseGridKey(raw)
    if (!parsed) continue
    const k = gridKey(parsed)
    if (seenKey.has(k)) continue
    seenKey.add(k)
    if (parsed.kind === 'cross') {
      usedCenters.add(parsed.center)
      seedCross.push(parsed)
    } else {
      usedSeqKeys.add(`${parsed.step}:${parsed.values[0]}`)
      seedSeq.push(parsed)
    }
  }

  const targetCross =
    difficulty === 1
      ? Math.min(count, Math.ceil(count * 0.7))
      : difficulty === 3
        ? Math.max(3, Math.floor(count * 0.5))
        : Math.ceil(count * 0.6)
  const crossNeed = Math.max(0, targetCross - seedCross.length)
  const seqNeed = Math.max(0, count - seedCross.length - seedSeq.length - crossNeed)

  const crossSource =
    difficulty === 1
      ? CROSS_POOL.filter((item) => item.center <= 49)
      : difficulty === 3
        ? CROSS_POOL.filter((item) => item.center >= 42)
        : CROSS_POOL
  const slots: GridSlot[] =
    difficulty === 1
      ? shuffle(['left', 'right', 'top', 'bottom', 'left', 'right', 'top'], rng)
      : difficulty === 3
        ? shuffle(['top', 'bottom', 'center', 'top', 'bottom', 'left', 'right'], rng)
        : shuffle(['top', 'bottom', 'left', 'right', 'center', 'top'], rng)

  const crossPicked: GridCrossProblem[] = [...seedCross]
  for (let i = 0; i < crossNeed; i += 1) {
    const targetSlot = slots[i % slots.length]!
    const cand =
      shuffle(
        crossSource.filter((item) => item.missing === targetSlot && !usedCenters.has(item.center)),
        rng,
      )[0] ??
      shuffle(
        CROSS_POOL.filter((item) => item.missing === targetSlot && !usedCenters.has(item.center)),
        rng,
      )[0]
    if (cand) {
      usedCenters.add(cand.center)
      crossPicked.push(cand)
    }
  }

  const seqSource =
    difficulty === 1
      ? SEQ_POOL.filter((item) => item.step === 2 || item.step === 5 || item.step === 10)
      : difficulty === 3
        ? SEQ_POOL.filter((item) => item.step < 0 || item.step === 3 || item.step === 5)
        : SEQ_POOL

  const seqPicked: GridSeqProblem[] = [...seedSeq]
  for (const item of shuffle([...seqSource, ...SEQ_POOL], rng)) {
    if (seqPicked.length >= seedSeq.length + seqNeed) break
    const key = `${item.step}:${item.values[0]}`
    if (usedSeqKeys.has(key)) continue
    usedSeqKeys.add(key)
    seqPicked.push(item)
  }

  return shuffle([...crossPicked, ...seqPicked].slice(0, count), rng)
}
