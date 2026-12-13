import { ROUND_SIZE, shuffle, type Mode, type Op } from './makeProblem'

export type SquirrelProblem = {
  start: number
  op1: Op
  step1: number
  mid: number
  op2: Op
  step2: number
  answer: number
}

export const SQUIRREL_MIN = 1
export const SQUIRREL_MAX = 10

export function squirrelSignature(p: SquirrelProblem): string {
  return `${p.start}${p.op1}${p.step1}${p.op2}${p.step2}`
}

export function isSquirrelProblem(raw: unknown): raw is SquirrelProblem {
  if (!raw || typeof raw !== 'object') return false
  const rec = raw as Record<string, unknown>
  const { start, op1, step1, mid, op2, step2, answer } = rec
  if (
    typeof start !== 'number' ||
    !Number.isInteger(start) ||
    start < SQUIRREL_MIN ||
    start > SQUIRREL_MAX
  ) {
    return false
  }
  if (op1 !== '+' && op1 !== '-') return false
  if (op2 !== '+' && op2 !== '-') return false
  if (typeof step1 !== 'number' || !Number.isInteger(step1) || step1 < 1 || step1 >= SQUIRREL_MAX) {
    return false
  }
  if (typeof step2 !== 'number' || !Number.isInteger(step2) || step2 < 1 || step2 >= SQUIRREL_MAX) {
    return false
  }
  if (typeof mid !== 'number' || !Number.isInteger(mid) || mid < SQUIRREL_MIN || mid > SQUIRREL_MAX) {
    return false
  }
  if (
    typeof answer !== 'number' ||
    !Number.isInteger(answer) ||
    answer < SQUIRREL_MIN ||
    answer > SQUIRREL_MAX
  ) {
    return false
  }
  const expectedMid = op1 === '+' ? start + step1 : start - step1
  if (mid !== expectedMid) return false
  const expectedAns = op2 === '+' ? mid + step2 : mid - step2
  return answer === expectedAns
}

function allForPattern(op1: Op, op2: Op): SquirrelProblem[] {
  const out: SquirrelProblem[] = []
  for (let start = SQUIRREL_MIN; start <= SQUIRREL_MAX; start += 1) {
    for (let step1 = 1; step1 <= SQUIRREL_MAX - 1; step1 += 1) {
      const mid = op1 === '+' ? start + step1 : start - step1
      if (mid < SQUIRREL_MIN || mid > SQUIRREL_MAX) continue
      for (let step2 = 1; step2 <= SQUIRREL_MAX - 1; step2 += 1) {
        const answer = op2 === '+' ? mid + step2 : mid - step2
        if (answer < SQUIRREL_MIN || answer > SQUIRREL_MAX) continue
        // 加减混合中避开 +k 后立刻 -k 原地踏步的无效题，锻炼真正两步计算
        if (op1 !== op2 && step1 === step2) continue
        out.push({ start, op1, step1, mid, op2, step2, answer })
      }
    }
  }
  return out
}

const POOL_ADD_ADD = allForPattern('+', '+')
const POOL_SUB_SUB = allForPattern('-', '-')
const POOL_ADD_SUB = allForPattern('+', '-')
const POOL_SUB_ADD = allForPattern('-', '+')

function takeUnique(
  pool: readonly SquirrelProblem[],
  count: number,
  rng: () => number,
  seen: Set<string>,
): SquirrelProblem[] {
  const out: SquirrelProblem[] = []
  for (const item of shuffle([...pool], rng)) {
    if (out.length >= count) break
    const sig = squirrelSignature(item)
    if (seen.has(sig)) continue
    seen.add(sig)
    out.push(item)
  }
  return out
}

/**
 * 生成一局 10 题小松鼠两步存松果：
 * - add: 纯连加 (a + b + c)
 * - sub: 纯连减 (a - b - c)
 * - mix: 加减混合为主（先加后减 + 先减后加），搭配连加与连减
 * 全程保证起点、第一步中间数 mid、最终得数均在 1..10 之间（不出现负数或超 10）。
 */
export function makeSquirrelRound(
  mode: Mode = 'mix',
  rng: () => number = Math.random,
  count = ROUND_SIZE,
): SquirrelProblem[] {
  const seen = new Set<string>()
  if (mode === 'add') {
    return takeUnique(POOL_ADD_ADD, count, rng, seen)
  }
  if (mode === 'sub') {
    return takeUnique(POOL_SUB_SUB, count, rng, seen)
  }

  const addSubCount = Math.max(1, Math.round(count * 0.3))
  const subAddCount = Math.max(1, Math.round(count * 0.3))
  const addAddCount = Math.max(1, Math.floor(count * 0.2))
  const subSubCount = Math.max(0, count - addSubCount - subAddCount - addAddCount)

  const picked: SquirrelProblem[] = [
    ...takeUnique(POOL_ADD_SUB, addSubCount, rng, seen),
    ...takeUnique(POOL_SUB_ADD, subAddCount, rng, seen),
    ...takeUnique(POOL_ADD_ADD, addAddCount, rng, seen),
    ...takeUnique(POOL_SUB_SUB, subSubCount, rng, seen),
  ]

  if (picked.length < count) {
    const rest = takeUnique(
      [...POOL_ADD_SUB, ...POOL_SUB_ADD, ...POOL_ADD_ADD, ...POOL_SUB_SUB],
      count - picked.length,
      rng,
      seen,
    )
    picked.push(...rest)
  }

  return shuffle(picked.slice(0, count), rng)
}
