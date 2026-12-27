import {
  DEFAULT_DIFFICULTY,
  parseProblemKey,
  problemKey,
  ROUND_SIZE,
  shuffle,
  type DifficultyLevel,
  type Mode,
  type Op,
  type Problem,
} from './makeProblem'

export const PAD_MIN = 1
export const PAD_MAX = 10

export function padSlot(pad: number): { col: number; row: number } {
  const clamped = Math.min(PAD_MAX, Math.max(PAD_MIN, pad))
  return { col: clamped - 1, row: (clamped - 1) % 2 }
}

export function padAnchor(pad: number): { x: number; y: number } {
  const slot = padSlot(pad)
  const x = Number((8.2 + slot.col * (83.6 / 9)).toFixed(2))
  const y = slot.row === 0 ? 44 : 80
  return { x, y }
}

export function frogStart(problem: Problem): number {
  return problem.a
}

export function frogSteps(problem: Problem): number {
  return problem.b
}

export function frogLanding(problem: Problem): number {
  return problem.answer
}

export function isFrogProblem(problem: Problem): boolean {
  if (problem.a < PAD_MIN || problem.a > PAD_MAX) return false
  if (problem.b < PAD_MIN || problem.b > PAD_MAX) return false
  if (problem.answer < PAD_MIN || problem.answer > PAD_MAX) return false
  if (problem.op === '+') return problem.a + problem.b === problem.answer
  return problem.op === '-' && problem.a - problem.b === problem.answer
}

function stepsFrom(pos: number, op: Op, used: ReadonlySet<string>): Problem[] {
  const out: Problem[] = []
  const room = op === '+' ? PAD_MAX - pos : pos - PAD_MIN
  for (let b = 1; b <= room; b += 1) {
    const problem: Problem =
      op === '+' ? { a: pos, b, op, answer: pos + b } : { a: pos, b, op, answer: pos - b }
    if (!used.has(problemKey(problem))) out.push(problem)
  }
  return out
}

function isImmediateReverse(problem: Problem, previous: Problem | null): boolean {
  return previous != null && problem.op !== previous.op && problem.b === previous.b
}

function selectFrogMissed(missedKeys: readonly string[], mode: Mode, cap = 3): Problem[] {
  const out: Problem[] = []
  const seen = new Set<string>()
  for (const raw of missedKeys) {
    if (out.length >= cap) break
    const p = parseProblemKey(raw)
    if (!p || !isFrogProblem(p)) continue
    if (mode === 'add' && p.op !== '+') continue
    if (mode === 'sub' && p.op !== '-') continue
    const k = problemKey(p)
    if (seen.has(k)) continue
    seen.add(k)
    out.push(p)
  }
  return out
}

function chooseStep(
  pos: number,
  ops: readonly Op[],
  rng: () => number,
  previous: Problem | null,
  used: ReadonlySet<string>,
  difficulty: DifficultyLevel,
  seeds: readonly Problem[],
): Problem | null {
  const fresh = ops.flatMap((op) => stepsFrom(pos, op, used))
  if (fresh.length === 0) return null
  const forward = fresh.filter((item) => !isImmediateReverse(item, previous))
  const candidates = forward.length > 0 ? forward : fresh

  // 1. 若有未使用的错题正好从当前荷叶出发，直接重出
  const seedKeys = new Set(seeds.filter((s) => !used.has(problemKey(s))).map(problemKey))
  if (seedKeys.size > 0) {
    const direct = candidates.filter((item) => seedKeys.has(problemKey(item)))
    if (direct.length > 0) return direct[0]!
    // 2. 否则尽量跳到某个未重出错题的起点荷叶上，保持链不断裂
    const targetStarts = new Set(seeds.filter((s) => !used.has(problemKey(s))).map((s) => s.a))
    const bridge = candidates.filter((item) => targetStarts.has(item.answer))
    if (bridge.length > 0) return shuffle(bridge, rng)[0]!
  }

  // 3. 按自适应难度偏好跳步跨度
  if (difficulty === 1) {
    const gentle = candidates.filter((item) => item.b <= 3)
    if (gentle.length > 0) return shuffle(gentle, rng)[0]!
  } else if (difficulty === 3) {
    const bold = candidates.filter((item) => item.b >= 3)
    if (bold.length > 0) return shuffle(bold, rng)[0]!
  }

  return shuffle(candidates, rng)[0]!
}

function openStarts(
  op: Op,
  used: ReadonlySet<string>,
  rng: () => number,
  seeds: readonly Problem[],
): number | null {
  const starts: number[] = []
  for (let pos = PAD_MIN; pos <= PAD_MAX; pos += 1) {
    if (stepsFrom(pos, op, used).length > 0) starts.push(pos)
  }
  if (starts.length === 0) return null
  const seedStarts = seeds
    .filter((s) => !used.has(problemKey(s)) && starts.includes(s.a))
    .map((s) => s.a)
  if (seedStarts.length > 0) return seedStarts[0]!
  return shuffle(starts, rng)[0]!
}

function chainMix(
  count: number,
  rng: () => number,
  seeds: readonly Problem[],
  difficulty: DifficultyLevel,
): Problem[] {
  let pos =
    seeds.length > 0 ? seeds[0]!.a : PAD_MIN + Math.floor(rng() * (PAD_MAX - PAD_MIN + 1))
  const used = new Set<string>()
  const out: Problem[] = []
  let previous: Problem | null = null
  for (let index = 0; index < count; index += 1) {
    const ops: Op[] = pos <= PAD_MIN ? ['+'] : pos >= PAD_MAX ? ['-'] : ['+', '-']
    const problem = chooseStep(pos, ops, rng, previous, used, difficulty, seeds)
    if (!problem) throw new Error('青蛙混合题链中断')
    out.push(problem)
    used.add(problemKey(problem))
    previous = problem
    pos = problem.answer
  }
  return out
}

function chainOneWay(
  op: Op,
  count: number,
  rng: () => number,
  seeds: readonly Problem[],
  difficulty: DifficultyLevel,
): Problem[] {
  const used = new Set<string>()
  const out: Problem[] = []
  let pos = openStarts(op, used, rng, seeds)
  if (pos == null) throw new Error('青蛙定向题没有起点')
  for (let index = 0; index < count; index += 1) {
    let problem = chooseStep(pos, [op], rng, null, used, difficulty, seeds)
    if (!problem) {
      pos = openStarts(op, used, rng, seeds)
      if (pos == null) throw new Error('青蛙定向题链中断')
      problem = chooseStep(pos, [op], rng, null, used, difficulty, seeds)
    }
    if (!problem) throw new Error('青蛙定向题链中断')
    out.push(problem)
    used.add(problemKey(problem))
    pos = problem.answer
  }
  return out
}

/** 青蛙新开局：10 以内且不含 0。混合模式全程落点接起点；只加/只减碰到 10 或 1 才换起点。 */
export function makeFrogRound(
  mode: Mode,
  rng: () => number = Math.random,
  count = ROUND_SIZE,
  missedKeys: readonly string[] = [],
  difficulty: DifficultyLevel = DEFAULT_DIFFICULTY,
): Problem[] {
  const seeds = selectFrogMissed(missedKeys, mode)
  if (mode === 'add') return chainOneWay('+', count, rng, seeds, difficulty)
  if (mode === 'sub') return chainOneWay('-', count, rng, seeds, difficulty)
  return chainMix(count, rng, seeds, difficulty)
}

export function frogFacesRight(from: number, to: number): boolean {
  if (to === from) return true
  return to > from
}
