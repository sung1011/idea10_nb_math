import { ROUND_SIZE, shuffle, type Mode, type Op } from './makeProblem'

export type TenboxProblem = {
  a: number
  op: Op
  b: number
  answer: number
}

export function tenboxSignature(p: TenboxProblem): string {
  return `${p.a}${p.op}${p.b}`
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
): TenboxProblem[] {
  const seen = new Set<string>()
  if (mode === 'add') return takeUnique(ADD_POOL, count, rng, seen)
  if (mode === 'sub') return takeUnique(SUB_POOL, count, rng, seen)
  const addCount = Math.ceil(count / 2)
  const subCount = count - addCount
  return shuffle(
    [...takeUnique(ADD_POOL, addCount, rng, seen), ...takeUnique(SUB_POOL, subCount, rng, seen)],
    rng,
  )
}
