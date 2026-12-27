export const RANGE_MAX = 10
export const DEFAULT_RANGE = 10
export const RANGE_LIMIT = 999
export const ROUND_SIZE = 10
const FAST_SAMPLE_THRESHOLD = 30
export const MISSED_POOL_LIMIT = 8
const MISSED_PER_ROUND = 2

/** 空、0、非正数回 10；小数取最近正整数；超过 999 按 999。 */
export function normalizeRange(raw: unknown): number {
  if (raw === '' || raw == null) return DEFAULT_RANGE
  const n = typeof raw === 'number' ? raw : Number(String(raw).trim())
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_RANGE
  const rounded = Math.round(n)
  if (rounded <= 0) return DEFAULT_RANGE
  return Math.min(RANGE_LIMIT, rounded)
}

export type Mode = 'add' | 'sub' | 'mix'
export type Op = '+' | '-'
export type DifficultyLevel = 1 | 2 | 3
export const DEFAULT_DIFFICULTY: DifficultyLevel = 2

export type Problem = {
  a: number
  b: number
  op: Op
  answer: number
}

export function problemKey(problem: Problem): string {
  return `${problem.a}${problem.op}${problem.b}`
}

export function parseProblemKey(key: string): Problem | null {
  const m = /^(\d{1,3})([+-])(\d{1,3})$/.exec(key)
  if (!m) return null
  const a = Number(m[1])
  const op = m[2] as Op
  const b = Number(m[3])
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0) return null
  if (op === '+') {
    const answer = a + b
    if (answer > RANGE_LIMIT) return null
    return { a, b, op, answer }
  }
  if (a < b || a > RANGE_LIMIT) return null
  return { a, b, op, answer: a - b }
}

/** 任一操作数为 0 或答案为 0，如 0+8、3-0、4-4。 */
export function isZeroRelated(problem: Problem): boolean {
  return problem.a === 0 || problem.b === 0 || problem.answer === 0
}

export function isProblemInScope(problem: Problem, mode: Mode, max: number, allowZero: boolean): boolean {
  if (mode === 'add' && problem.op !== '+') return false
  if (mode === 'sub' && problem.op !== '-') return false
  if (!allowZero && isZeroRelated(problem)) return false
  if (problem.op === '+') return problem.a >= 0 && problem.b >= 0 && problem.answer <= max
  return problem.a >= problem.b && problem.b >= 0 && problem.a <= max
}

export function allAddProblems(range = RANGE_MAX): Problem[] {
  const max = normalizeRange(range)
  const out: Problem[] = []
  for (let a = 0; a <= max; a += 1) {
    for (let b = 0; b <= max; b += 1) {
      const answer = a + b
      if (answer <= max) {
        out.push({ a, b, op: '+', answer })
      }
    }
  }
  return out
}

export function allSubProblems(range = RANGE_MAX): Problem[] {
  const max = normalizeRange(range)
  const out: Problem[] = []
  for (let a = 0; a <= max; a += 1) {
    for (let b = 0; b <= max; b += 1) {
      if (a >= b) {
        out.push({ a, b, op: '-', answer: a - b })
      }
    }
  }
  return out
}

export function allProblems(mode: Mode, range = RANGE_MAX): Problem[] {
  if (mode === 'add') return allAddProblems(range)
  if (mode === 'sub') return allSubProblems(range)
  return [...allAddProblems(range), ...allSubProblems(range)]
}

export function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    const current = out[i]!
    out[i] = out[j]!
    out[j] = current
  }
  return out
}

export function sampleUnique<T>(pool: readonly T[], count: number, rng: () => number): T[] {
  if (count > pool.length) {
    throw new Error(`题库不足：需要 ${count} 题，只有 ${pool.length} 题`)
  }
  return shuffle(pool, rng).slice(0, count)
}

function pickOnePreferNormal(pool: readonly Problem[], rng: () => number): Problem {
  const normals = pool.filter((item) => !isZeroRelated(item))
  const source = normals.length > 0 ? normals : pool
  return sampleUnique(source, 1, rng)[0]!
}

/** 单次遍历抽样，含 0 题最多 1 道，不因过滤空转。 */
export function sampleWithZeroCap(
  pool: readonly Problem[],
  count: number,
  rng: () => number,
  alreadyZero = false,
): Problem[] {
  const shuffled = shuffle(pool, rng)
  const out: Problem[] = []
  let zeros = alreadyZero ? 1 : 0
  for (const item of shuffled) {
    if (out.length >= count) break
    if (isZeroRelated(item)) {
      if (zeros >= 1) continue
      zeros += 1
    }
    out.push(item)
  }
  if (out.length < count) {
    for (const item of shuffled) {
      if (out.length >= count) break
      if (out.some((picked) => problemKey(picked) === problemKey(item))) continue
      if (isZeroRelated(item) && zeros >= 1) continue
      if (isZeroRelated(item)) zeros += 1
      out.push(item)
    }
  }
  if (out.length < count && shuffled.length > 0) {
    let cursor = 0
    while (out.length < count && cursor < shuffled.length * count) {
      const item = shuffled[cursor % shuffled.length]!
      cursor += 1
      if (isZeroRelated(item) && zeros >= 1 && shuffled.some((entry) => !isZeroRelated(entry))) continue
      if (isZeroRelated(item) && zeros < 1) zeros += 1
      out.push(item)
    }
  }
  if (out.length < count) {
    throw new Error(`题库不足：需要 ${count} 题，只抽到 ${out.length} 题`)
  }
  return out
}

function randInt(min: number, max: number, rng: () => number): number {
  return min + Math.floor(rng() * (max - min + 1))
}

function randomOneForOp(op: Op, max: number, allowZero: boolean, rng: () => number): Problem {
  if (!allowZero) {
    if (op === '+') {
      const answer = randInt(2, max, rng)
      const a = randInt(1, answer - 1, rng)
      return { a, b: answer - a, op: '+', answer }
    }
    const a = randInt(2, max, rng)
    const b = randInt(1, a - 1, rng)
    return { a, b, op: '-', answer: a - b }
  }
  if (op === '+') {
    const answer = randInt(0, max, rng)
    const a = randInt(0, answer, rng)
    return { a, b: answer - a, op: '+', answer }
  }
  const a = randInt(0, max, rng)
  const b = randInt(0, a, rng)
  return { a, b, op: '-', answer: a - b }
}

function matchesDifficulty(problem: Problem, difficulty: DifficultyLevel, max: number): boolean {
  if (difficulty === 2) return true
  const top = Math.max(problem.a, problem.b, problem.answer)
  if (difficulty === 1) {
    if (max <= 10) {
      return top <= Math.max(5, Math.ceil(max * 0.7))
    }
    const easyCap = Math.max(10, Math.ceil(max * 0.7))
    if (top > easyCap) return false
    if (problem.op === '+') return (problem.a % 10) + (problem.b % 10) < 10
    return problem.a % 10 >= problem.b % 10
  }
  // difficulty === 3
  if (isZeroRelated(problem)) return false
  if (max <= 10) {
    return top >= Math.min(max, 7) && problem.a >= 2 && problem.b >= 2 && problem.answer >= 2
  }
  if (top < 11) return false
  if (problem.op === '+') return (problem.a % 10) + (problem.b % 10) >= 10
  return problem.a % 10 < problem.b % 10
}

function preferPoolByDifficulty(
  pool: readonly Problem[],
  count: number,
  difficulty: DifficultyLevel,
  max: number,
): Problem[] {
  if (difficulty === 2) return [...pool]
  const preferred = pool.filter((item) => matchesDifficulty(item, difficulty, max))
  return preferred.length >= Math.max(count, 4) ? preferred : [...pool]
}

/** 大范围（如 N > 30 直至 999）O(count) 按需拒绝采样，避免构造百万级候选数组。 */
function sampleLargeRange(
  mode: Mode,
  count: number,
  rng: () => number,
  max: number,
  allowZero: boolean,
  seeds: readonly Problem[],
  difficulty: DifficultyLevel = DEFAULT_DIFFICULTY,
): Problem[] {
  const out: Problem[] = []
  const seen = new Set<string>()
  let zeros = 0

  for (const seed of seeds) {
    if (out.length >= count) break
    const key = problemKey(seed)
    if (seen.has(key)) continue
    if (isZeroRelated(seed)) {
      if (!allowZero || zeros >= 1) continue
      zeros += 1
    }
    seen.add(key)
    out.push(seed)
  }

  const pushUnique = (op: Op) => {
    const sampleMax = difficulty === 1 ? Math.max(10, Math.ceil(max * 0.65)) : max
    for (let tries = 0; tries < 400; tries += 1) {
      const canZero = allowZero && difficulty !== 3 && zeros < 1 && rng() < 0.08
      const candidate = randomOneForOp(op, tries < 180 ? sampleMax : max, canZero, rng)
      const key = problemKey(candidate)
      if (seen.has(key)) continue
      if (tries < 140 && !matchesDifficulty(candidate, difficulty, max)) continue
      if (isZeroRelated(candidate)) {
        if (!allowZero || zeros >= 1) continue
        zeros += 1
      }
      seen.add(key)
      out.push(candidate)
      return
    }
  }

  if (mode === 'mix') {
    if (!out.some((item) => item.op === '+') && out.length < count) pushUnique('+')
    if (!out.some((item) => item.op === '-') && out.length < count) pushUnique('-')
  }

  let guard = 0
  while (out.length < count && guard < count * 500) {
    guard += 1
    const op: Op = mode === 'add' ? '+' : mode === 'sub' ? '-' : rng() < 0.5 ? '+' : '-'
    pushUnique(op)
  }

  return shuffle(out, rng)
}

function selectMissedSeeds(
  missedKeys: readonly string[],
  mode: Mode,
  max: number,
  allowZero: boolean,
  count: number,
): Problem[] {
  if (missedKeys.length === 0 || count <= 0) return []
  const cap = Math.min(MISSED_PER_ROUND, Math.max(1, count - 2))
  const picked: Problem[] = []
  const seen = new Set<string>()
  let zeros = 0
  for (const raw of missedKeys) {
    if (picked.length >= cap) break
    const parsed = parseProblemKey(raw)
    if (!parsed || !isProblemInScope(parsed, mode, max, allowZero)) continue
    const key = problemKey(parsed)
    if (seen.has(key)) continue
    if (isZeroRelated(parsed)) {
      if (zeros >= 1) continue
      zeros += 1
    }
    seen.add(key)
    picked.push(parsed)
  }
  return picked
}

export function updateMissedKeys(
  existing: readonly string[],
  problems: readonly Problem[],
  wrongOnce: readonly boolean[],
): string[] {
  const next = existing.filter((key) => parseProblemKey(key) !== null)
  for (let i = 0; i < problems.length; i += 1) {
    const problem = problems[i]
    if (!problem) continue
    const key = problemKey(problem)
    const idx = next.indexOf(key)
    if (wrongOnce[i]) {
      if (idx >= 0) next.splice(idx, 1)
      next.unshift(key)
    } else if (idx >= 0) {
      next.splice(idx, 1)
    }
  }
  return next.slice(0, MISSED_POOL_LIMIT)
}

export function makeRound(
  mode: Mode,
  count = ROUND_SIZE,
  rng: () => number = Math.random,
  range = RANGE_MAX,
  allowZero = true,
  missedKeys: readonly string[] = [],
  difficulty: DifficultyLevel = DEFAULT_DIFFICULTY,
): Problem[] {
  const max = normalizeRange(range)
  const seeds = selectMissedSeeds(missedKeys, mode, max, allowZero, count)

  if (max > FAST_SAMPLE_THRESHOLD) {
    return sampleLargeRange(mode, count, rng, max, allowZero, seeds, difficulty)
  }

  const baseAdds = allowZero
    ? allAddProblems(max)
    : allAddProblems(max).filter((item) => !isZeroRelated(item))
  const baseSubs = allowZero
    ? allSubProblems(max)
    : allSubProblems(max).filter((item) => !isZeroRelated(item))
  const adds = preferPoolByDifficulty(
    baseAdds,
    mode === 'mix' ? Math.ceil(count / 2) : count,
    difficulty,
    max,
  )
  const subs = preferPoolByDifficulty(
    baseSubs,
    mode === 'mix' ? Math.ceil(count / 2) : count,
    difficulty,
    max,
  )

  if (seeds.length === 0) {
    if (mode === 'add' || mode === 'sub') {
      const pool = mode === 'add' ? adds : subs
      return allowZero ? sampleWithZeroCap(pool, count, rng) : sampleUnique(pool, count, rng)
    }
    if (!allowZero) {
      const addPick = sampleUnique(adds, 1, rng)[0]!
      const subPick = sampleUnique(subs, 1, rng)[0]!
      const restPool = [...adds, ...subs].filter(
        (item) => problemKey(item) !== problemKey(addPick) && problemKey(item) !== problemKey(subPick),
      )
      const rest = sampleUnique(restPool, count - 2, rng)
      return shuffle([addPick, subPick, ...rest], rng)
    }

    const addPick = pickOnePreferNormal(adds, rng)
    const usedZero = isZeroRelated(addPick)
    const subSource = usedZero ? subs.filter((item) => !isZeroRelated(item)) : subs
    const subPick = pickOnePreferNormal(subSource.length > 0 ? subSource : subs, rng)
    const restPool = [...adds, ...subs].filter(
      (item) => problemKey(item) !== problemKey(addPick) && problemKey(item) !== problemKey(subPick),
    )
    const rest = sampleWithZeroCap(restPool, count - 2, rng, usedZero || isZeroRelated(subPick))
    return shuffle([addPick, subPick, ...rest], rng)
  }

  const picked = [...seeds]
  const pickedKeys = new Set(picked.map(problemKey))
  let usedZero = picked.some(isZeroRelated)

  if (mode === 'mix') {
    if (!picked.some((item) => item.op === '+') && picked.length < count) {
      const pool = adds.filter(
        (item) => !pickedKeys.has(problemKey(item)) && (!usedZero || !isZeroRelated(item)),
      )
      if (pool.length > 0) {
        const addOne = pickOnePreferNormal(pool, rng)
        picked.push(addOne)
        pickedKeys.add(problemKey(addOne))
        if (isZeroRelated(addOne)) usedZero = true
      }
    }
    if (!picked.some((item) => item.op === '-') && picked.length < count) {
      const pool = subs.filter(
        (item) => !pickedKeys.has(problemKey(item)) && (!usedZero || !isZeroRelated(item)),
      )
      if (pool.length > 0) {
        const subOne = pickOnePreferNormal(pool, rng)
        picked.push(subOne)
        pickedKeys.add(problemKey(subOne))
        if (isZeroRelated(subOne)) usedZero = true
      }
    }
  }

  const fullPool = mode === 'add' ? adds : mode === 'sub' ? subs : [...adds, ...subs]
  const remainPool = fullPool.filter((item) => !pickedKeys.has(problemKey(item)))
  const needed = count - picked.length
  if (needed <= 0) return shuffle(picked.slice(0, count), rng)
  const fallbackPool = (
    mode === 'add' ? baseAdds : mode === 'sub' ? baseSubs : [...baseAdds, ...baseSubs]
  ).filter((item) => !pickedKeys.has(problemKey(item)))
  const sourcePool = remainPool.length >= needed ? remainPool : fallbackPool
  const rest = allowZero
    ? sampleWithZeroCap(sourcePool, needed, rng, usedZero)
    : sampleUnique(sourcePool, needed, rng)
  return shuffle([...picked, ...rest], rng)
}

/** 图形玩法：10 以内且 a、b、得数都不为 0。 */
export function makeNoZeroRound(
  mode: Mode,
  count = ROUND_SIZE,
  rng: () => number = Math.random,
  range = RANGE_MAX,
  missedKeys: readonly string[] = [],
  difficulty: DifficultyLevel = DEFAULT_DIFFICULTY,
): Problem[] {
  return makeRound(mode, count, rng, range, false, missedKeys, difficulty)
}

export function parseInput(raw: string): number | null {
  if (!/^\d{1,3}$/.test(raw)) return null
  return Number(raw)
}

export function practiceInputMaxLen(range = RANGE_MAX): number {
  return String(normalizeRange(range)).length
}

export function isCorrect(problem: Problem, raw: string): boolean {
  const value = parseInput(raw)
  return value !== null && value === problem.answer
}

export function mulberry32(seed: number): () => number {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}
