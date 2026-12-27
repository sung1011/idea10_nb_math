import { DEFAULT_DIFFICULTY, ROUND_SIZE, shuffle, type DifficultyLevel } from './makeProblem'

export type TrainCarTint = 'coral' | 'teal' | 'gold' | 'berry' | 'mint'

export type TrainCar = {
  id: string
  value: number
  tint: TrainCarTint
}

export type TrainProblem = {
  target: number
  cars: TrainCar[]
}

export const TRAIN_CAR_COUNT = 5
export const TRAIN_TARGET_MIN = 5
export const TRAIN_TARGET_MAX = 10

const TINTS: readonly TrainCarTint[] = ['coral', 'teal', 'gold', 'berry', 'mint']

export function isValidTrainCar(car: unknown): car is TrainCar {
  if (!car || typeof car !== 'object') return false
  const rec = car as Record<string, unknown>
  return (
    typeof rec.id === 'string' &&
    rec.id.length > 0 &&
    typeof rec.value === 'number' &&
    Number.isInteger(rec.value) &&
    rec.value >= 1 &&
    rec.value <= 9 &&
    typeof rec.tint === 'string' &&
    (TINTS as readonly string[]).includes(rec.tint)
  )
}

export function hasValidPair(cars: readonly TrainCar[], target: number): boolean {
  for (let i = 0; i < cars.length; i += 1) {
    for (let j = i + 1; j < cars.length; j += 1) {
      if (cars[i]!.value + cars[j]!.value === target) return true
    }
  }
  return false
}

export function isTrainProblem(problem: unknown): problem is TrainProblem {
  if (!problem || typeof problem !== 'object') return false
  const rec = problem as Record<string, unknown>
  if (
    typeof rec.target !== 'number' ||
    !Number.isInteger(rec.target) ||
    rec.target < TRAIN_TARGET_MIN ||
    rec.target > TRAIN_TARGET_MAX
  ) {
    return false
  }
  if (!Array.isArray(rec.cars) || rec.cars.length !== TRAIN_CAR_COUNT) return false
  const seenIds = new Set<string>()
  for (const item of rec.cars) {
    if (!isValidTrainCar(item) || seenIds.has(item.id)) return false
    seenIds.add(item.id)
  }
  return hasValidPair(rec.cars, rec.target)
}

export function trainKey(problem: TrainProblem): string {
  let bestA = 9
  let bestB = 9
  for (let i = 0; i < problem.cars.length; i += 1) {
    for (let j = i + 1; j < problem.cars.length; j += 1) {
      const a = Math.min(problem.cars[i]!.value, problem.cars[j]!.value)
      const b = Math.max(problem.cars[i]!.value, problem.cars[j]!.value)
      if (a + b === problem.target && a < bestA) {
        bestA = a
        bestB = b
      }
    }
  }
  return bestA + bestB === problem.target ? `${problem.target}:${bestA}+${bestB}` : `${problem.target}`
}

export function parseTrainKey(key: string): { target: number; pair: [number, number] | null } | null {
  const m = /^(\d{1,2})(?::(\d)\+(\d))?$/.exec(key)
  if (!m) return null
  const target = Number(m[1])
  if (!Number.isInteger(target) || target < TRAIN_TARGET_MIN || target > TRAIN_TARGET_MAX) return null
  if (m[2] && m[3]) {
    const a = Number(m[2])
    const b = Number(m[3])
    if (a >= 1 && b >= 1 && a <= 9 && b <= 9 && a + b === target) {
      return { target, pair: [a, b] }
    }
    return null
  }
  return { target, pair: null }
}

function buildProblemForTarget(
  target: number,
  rng: () => number,
  forcedPair: [number, number] | null = null,
  difficulty: DifficultyLevel = DEFAULT_DIFFICULTY,
): TrainProblem {
  let first: number
  let second: number
  if (forcedPair) {
    ;[first, second] = forcedPair
  } else {
    const pairs: [number, number][] = []
    for (let a = 1; a <= Math.floor(target / 2); a += 1) {
      const b = target - a
      if (b >= 1 && b <= 9) pairs.push([a, b])
    }
    const preferred =
      difficulty === 3
        ? pairs.filter(([a]) => a >= 2)
        : difficulty === 1
          ? pairs.filter(([a]) => a <= 3)
          : pairs
    ;[first, second] = shuffle(preferred.length > 0 ? preferred : pairs, rng)[0]!
  }
  const values: number[] = [first, second]

  const distractorBase = difficulty === 3 ? [2, 3, 4, 5, 6, 7, 8, 9, 1] : [1, 2, 3, 4, 5, 6, 7, 8, 9]
  const candidates = shuffle(distractorBase, rng)
  for (const val of candidates) {
    if (values.length >= TRAIN_CAR_COUNT) break
    const countSame = values.filter((v) => v === val).length
    if (countSame >= 1 && val * 2 !== target) continue
    if (countSame >= 2) continue
    values.push(val)
  }
  while (values.length < TRAIN_CAR_COUNT) {
    values.push(1 + (values.length % 9))
  }

  const shuffledValues = shuffle(values, rng)
  const tints = shuffle([...TINTS], rng)
  const cars: TrainCar[] = shuffledValues.map((value, idx) => ({
    id: `c${idx}`,
    value,
    tint: tints[idx % tints.length]!,
  }))
  return { target, cars }
}

function problemSignature(problem: TrainProblem): string {
  const sorted = problem.cars
    .map((c) => c.value)
    .slice()
    .sort((a, b) => a - b)
  return `${problem.target}:${sorted.join(',')}`
}

/** 生成一局 10 题小火车：默认一半聚焦「凑 10」，一半覆盖 6–9 分合，每题 5 节备选车厢必含至少一组解。 */
export function makeTrainRound(
  rng: () => number = Math.random,
  count = ROUND_SIZE,
  missedKeys: readonly string[] = [],
  difficulty: DifficultyLevel = DEFAULT_DIFFICULTY,
): TrainProblem[] {
  const seedSpecs: Array<{ target: number; pair: [number, number] | null }> = []
  const seenSeed = new Set<string>()
  for (const raw of missedKeys) {
    if (seedSpecs.length >= Math.min(3, Math.max(1, count - 2))) break
    const parsed = parseTrainKey(raw)
    if (!parsed || seenSeed.has(raw)) continue
    seenSeed.add(raw)
    seedSpecs.push(parsed)
  }

  const tenCount =
    difficulty === 1
      ? Math.max(2, Math.floor(count * 0.3))
      : difficulty === 3
        ? Math.min(count, Math.ceil(count * 0.7))
        : Math.ceil(count / 2)
  const otherPool =
    difficulty === 1
      ? [5, 6, 7, 8, 5, 6, 7, 6, 8]
      : difficulty === 3
        ? [8, 9, 9, 8, 7, 9, 8]
        : [6, 7, 8, 9, 7, 8, 9, 6, 5]

  const remainCount = Math.max(0, count - seedSpecs.length)
  const remainTen = Math.max(
    0,
    Math.min(remainCount, tenCount - seedSpecs.filter((s) => s.target === 10).length),
  )
  const rawTargets: number[] = []
  for (let i = 0; i < remainTen; i += 1) rawTargets.push(10)
  const pickedOthers = shuffle(otherPool, rng)
  for (let i = 0; rawTargets.length < remainCount; i += 1) {
    rawTargets.push(pickedOthers[i % pickedOthers.length]!)
  }

  const specs: Array<{ target: number; pair: [number, number] | null }> = shuffle(
    [...seedSpecs, ...rawTargets.map((target) => ({ target, pair: null }))],
    rng,
  ).slice(0, count)

  const out: TrainProblem[] = []
  let prevSig = ''
  for (const spec of specs) {
    let chosen = buildProblemForTarget(spec.target, rng, spec.pair, difficulty)
    for (let tries = 0; tries < 12; tries += 1) {
      if (problemSignature(chosen) !== prevSig) break
      chosen = buildProblemForTarget(spec.target, rng, spec.pair, difficulty)
    }
    prevSig = problemSignature(chosen)
    out.push(chosen)
  }
  return out
}
