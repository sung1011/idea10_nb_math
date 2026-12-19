import { ROUND_SIZE, shuffle } from './makeProblem'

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
    if (typeof missingIndex !== 'number' || !Number.isInteger(missingIndex) || missingIndex < 2 || missingIndex > 4) {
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
 * 生成一局 10 题「🧩 百数表」（6 道百数表十字格挖空 + 4 道等差数列找规律，答案均在 1..99）
 */
export function makeGridRound(
  rng: () => number = Math.random,
  count = ROUND_SIZE,
): GridProblem[] {
  const crossCount = Math.ceil(count * 0.6)
  const seqCount = count - crossCount

  // 十字格尽量覆盖不同方位（上/下/左/右/中）且中心数不重复
  const slots: GridSlot[] = shuffle(['top', 'bottom', 'left', 'right', 'center', 'top'], rng)
  const usedCenters = new Set<number>()
  const crossPicked: GridCrossProblem[] = []
  for (const targetSlot of slots.slice(0, crossCount)) {
    const cand = shuffle(
      CROSS_POOL.filter((item) => item.missing === targetSlot && !usedCenters.has(item.center)),
      rng,
    )[0]
    if (cand) {
      usedCenters.add(cand.center)
      crossPicked.push(cand)
    }
  }

  // 数列尽量涵盖不同步长
  const usedSeqKeys = new Set<string>()
  const seqPicked: GridSeqProblem[] = []
  for (const item of shuffle([...SEQ_POOL], rng)) {
    if (seqPicked.length >= seqCount) break
    const key = `${item.step}:${item.values[0]}`
    if (usedSeqKeys.has(key)) continue
    usedSeqKeys.add(key)
    seqPicked.push(item)
  }

  return shuffle([...crossPicked, ...seqPicked], rng)
}
