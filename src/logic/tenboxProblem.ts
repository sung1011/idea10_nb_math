import {
  DEFAULT_DIFFICULTY,
  ROUND_SIZE,
  shuffle,
  type DifficultyLevel,
  type Mode,
  type Op,
} from './makeProblem'

export type TenboxProblem = {
  a: number
  op: Op
  b: number
  answer: number
}

export function tenboxSignature(p: TenboxProblem): string {
  return `${p.a}${p.op}${p.b}`
}

export function parseTenboxKey(key: string): TenboxProblem | null {
  const m = /^(\d{1,2})([+-])(\d)$/.exec(key)
  if (!m) return null
  const a = Number(m[1])
  const op = m[2] as Op
  const b = Number(m[3])
  const answer = op === '+' ? a + b : a - b
  const problem: TenboxProblem = { a, op, b, answer }
  return isTenboxProblem(problem) ? problem : null
}

export function isTenboxProblem(raw: unknown): raw is TenboxProblem {
  if (!raw || typeof raw !== 'object') return false
  const rec = raw as Record<string, unknown>
  const { a, op, b, answer } = rec
  if (typeof a !== 'number' || !Number.isInteger(a)) return false
  if (typeof b !== 'number' || !Number.isInteger(b)) return false
  if (typeof answer !== 'number' || !Number.isInteger(answer)) return false
  if (op === '+') {
    return a >= 6 && a <= 9 && b >= 2 && b <= 9 && answer === a + b && answer >= 11 && answer <= 18
  }
  if (op === '-') {
    return (
      a >= 11 &&
      a <= 18 &&
      b >= 2 &&
      b <= 9 &&
      a % 10 < b &&
      answer === a - b &&
      answer >= 2 &&
      answer <= 9
    )
  }
  return false
}

function buildAddPool(): TenboxProblem[] {
  const out: TenboxProblem[] = []
  for (let a = 6; a <= 9; a += 1) {
    for (let b = 2; b <= 9; b += 1) {
      const answer = a + b
      if (answer >= 11 && answer <= 18) {
        out.push({ a, op: '+', b, answer })
      }
    }
  }
  return out
}

function buildSubPool(): TenboxProblem[] {
  const out: TenboxProblem[] = []
  for (let a = 11; a <= 18; a += 1) {
    const ones = a % 10
    for (let b = ones + 1; b <= 9; b += 1) {
      const answer = a - b
      if (answer >= 2 && answer <= 9) {
        out.push({ a, op: '-', b, answer })
      }
    }
  }
  return out
}

const ADD_POOL = buildAddPool()
const SUB_POOL = buildSubPool()

function filterTenboxPool(
  pool: readonly TenboxProblem[],
  op: Op,
  difficulty: DifficultyLevel,
): readonly TenboxProblem[] {
  if (difficulty === 2) return pool
  if (op === '+') {
    const filtered =
      difficulty === 1
        ? pool.filter((p) => p.a >= 8)
        : pool.filter((p) => p.a <= 8 && p.b >= 5)
    return filtered.length >= 6 ? filtered : pool
  }
  const filtered =
    difficulty === 1
      ? pool.filter((p) => p.a <= 13 || p.b === 9)
      : pool.filter((p) => p.a >= 13 && p.b >= 6 && p.b <= 8)
  return filtered.length >= 6 ? filtered : pool
}

function takeUnique(
  pool: readonly TenboxProblem[],
  count: number,
  rng: () => number,
  seen: Set<string>,
): TenboxProblem[] {
  const out: TenboxProblem[] = []
  for (const item of shuffle([...pool], rng)) {
    if (out.length >= count) break
    const sig = tenboxSignature(item)
    if (seen.has(sig)) continue
    seen.add(sig)
    out.push(item)
  }
  return out
}

/**
 * 生成一局 10 题「📦 凑十箱」（20 以内进位加法凑十法 + 退位减法破十法）：
 * - add: 10 道进位加法 (a ∈ 6..9, b ∈ 2..9, a+b ∈ 11..18)
 * - sub: 10 道退位减法 (a ∈ 11..18, b ∈ 2..9, a%10 < b, a-b ∈ 2..9)
 * - mix: 5 道进位加法 + 5 道退位减法打乱
 */
export function makeTenboxRound(
  mode: Mode = 'mix',
  rng: () => number = Math.random,
  count = ROUND_SIZE,
  missedKeys: readonly string[] = [],
  difficulty: DifficultyLevel = DEFAULT_DIFFICULTY,
): TenboxProblem[] {
  const seen = new Set<string>()
  const picked: TenboxProblem[] = []
  const seedCap = Math.min(3, Math.max(1, count - 2))

  for (const raw of missedKeys) {
    if (picked.length >= seedCap) break
    const parsed = parseTenboxKey(raw)
    if (!parsed) continue
    if (mode === 'add' && parsed.op !== '+') continue
    if (mode === 'sub' && parsed.op !== '-') continue
    const sig = tenboxSignature(parsed)
    if (seen.has(sig)) continue
    seen.add(sig)
    picked.push(parsed)
  }

  const addPool = filterTenboxPool(ADD_POOL, '+', difficulty)
  const subPool = filterTenboxPool(SUB_POOL, '-', difficulty)

  if (mode === 'add') {
    picked.push(...takeUnique(addPool, count - picked.length, rng, seen))
    if (picked.length < count) picked.push(...takeUnique(ADD_POOL, count - picked.length, rng, seen))
    return shuffle(picked.slice(0, count), rng)
  }
  if (mode === 'sub') {
    picked.push(...takeUnique(subPool, count - picked.length, rng, seen))
    if (picked.length < count) picked.push(...takeUnique(SUB_POOL, count - picked.length, rng, seen))
    return shuffle(picked.slice(0, count), rng)
  }

  const targetAdd = Math.ceil(count / 2)
  const needAdd = Math.max(0, targetAdd - picked.filter((p) => p.op === '+').length)
  const needSub = Math.max(0, count - picked.length - needAdd)
  picked.push(...takeUnique(addPool, needAdd, rng, seen))
  picked.push(...takeUnique(subPool, needSub, rng, seen))
  if (picked.length < count) {
    picked.push(...takeUnique([...ADD_POOL, ...SUB_POOL], count - picked.length, rng, seen))
  }
  return shuffle(picked.slice(0, count), rng)
}
