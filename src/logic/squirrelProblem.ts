import {
  DEFAULT_DIFFICULTY,
  ROUND_SIZE,
  shuffle,
  type DifficultyLevel,
  type Mode,
  type Op,
} from './makeProblem'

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

export function parseSquirrelKey(key: string): SquirrelProblem | null {
  const m = /^(\d{1,2})([+-])(\d)([+-])(\d)$/.exec(key)
  if (!m) return null
  const start = Number(m[1])
  const op1 = m[2] as Op
  const step1 = Number(m[3])
  const op2 = m[4] as Op
  const step2 = Number(m[5])
  const mid = op1 === '+' ? start + step1 : start - step1
  const answer = op2 === '+' ? mid + step2 : mid - step2
  const problem: SquirrelProblem = { start, op1, step1, mid, op2, step2, answer }
  return isSquirrelProblem(problem) ? problem : null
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

function filterSquirrelByDifficulty(
  pool: readonly SquirrelProblem[],
  difficulty: DifficultyLevel,
): readonly SquirrelProblem[] {
  if (difficulty === 2) return pool
  const filtered =
    difficulty === 1
      ? pool.filter((p) => p.step1 <= 3 && p.step2 <= 3)
      : pool.filter((p) => p.step1 + p.step2 >= 5)
  return filtered.length >= 6 ? filtered : pool
}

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

function squirrelMatchesMode(p: SquirrelProblem, mode: Mode): boolean {
  if (mode === 'add') return p.op1 === '+' && p.op2 === '+'
  if (mode === 'sub') return p.op1 === '-' && p.op2 === '-'
  return true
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
  missedKeys: readonly string[] = [],
  difficulty: DifficultyLevel = DEFAULT_DIFFICULTY,
): SquirrelProblem[] {
  const seen = new Set<string>()
  const picked: SquirrelProblem[] = []
  const seedCap = Math.min(3, Math.max(1, count - 2))

  for (const raw of missedKeys) {
    if (picked.length >= seedCap) break
    const parsed = parseSquirrelKey(raw)
    if (!parsed || !squirrelMatchesMode(parsed, mode)) continue
    const sig = squirrelSignature(parsed)
    if (seen.has(sig)) continue
    seen.add(sig)
    picked.push(parsed)
  }

  const remain = Math.max(0, count - picked.length)
  if (mode === 'add') {
    const primary = filterSquirrelByDifficulty(POOL_ADD_ADD, difficulty)
    picked.push(...takeUnique(primary, remain, rng, seen))
    if (picked.length < count) picked.push(...takeUnique(POOL_ADD_ADD, count - picked.length, rng, seen))
    return shuffle(picked.slice(0, count), rng)
  }
  if (mode === 'sub') {
    const primary = filterSquirrelByDifficulty(POOL_SUB_SUB, difficulty)
    picked.push(...takeUnique(primary, remain, rng, seen))
    if (picked.length < count) picked.push(...takeUnique(POOL_SUB_SUB, count - picked.length, rng, seen))
    return shuffle(picked.slice(0, count), rng)
  }

  const addSubPool = filterSquirrelByDifficulty(POOL_ADD_SUB, difficulty)
  const subAddPool = filterSquirrelByDifficulty(POOL_SUB_ADD, difficulty)
  const addAddPool = filterSquirrelByDifficulty(POOL_ADD_ADD, difficulty)
  const subSubPool = filterSquirrelByDifficulty(POOL_SUB_SUB, difficulty)

  const mixShare = difficulty === 1 ? 0.2 : difficulty === 3 ? 0.4 : 0.3
  const addSubCount = Math.max(1, Math.round(remain * mixShare))
  const subAddCount = Math.max(1, Math.round(remain * mixShare))
  const addAddCount = Math.max(0, Math.floor((remain - addSubCount - subAddCount) / 2))
  const subSubCount = Math.max(0, remain - addSubCount - subAddCount - addAddCount)

  picked.push(
    ...takeUnique(addSubPool, addSubCount, rng, seen),
    ...takeUnique(subAddPool, subAddCount, rng, seen),
    ...takeUnique(addAddPool, addAddCount, rng, seen),
    ...takeUnique(subSubPool, subSubCount, rng, seen),
  )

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
