import {
  DEFAULT_DIFFICULTY,
  ROUND_SIZE,
  shuffle,
  type DifficultyLevel,
  type Mode,
  type Op,
} from './makeProblem'

export type CrocSign = '>' | '=' | '<'

export type CrocSide =
  | { kind: 'num'; value: number }
  | { kind: 'expr'; a: number; op: Op; b: number; value: number }

export type CrocProblem = {
  left: CrocSide
  right: CrocSide
  answer: CrocSign
}

export const CROC_MIN = 1
export const CROC_MAX = 10

export function compareValues(left: number, right: number): CrocSign {
  if (left > right) return '>'
  if (left < right) return '<'
  return '='
}

export function formatCrocSide(side: CrocSide): string {
  if (side.kind === 'num') return String(side.value)
  return `${side.a} ${side.op === '-' ? '−' : '+'} ${side.b}`
}

export function isValidCrocSide(side: unknown): side is CrocSide {
  if (!side || typeof side !== 'object') return false
  const rec = side as Record<string, unknown>
  if (
    typeof rec.value !== 'number' ||
    !Number.isInteger(rec.value) ||
    rec.value < CROC_MIN ||
    rec.value > CROC_MAX
  ) {
    return false
  }
  if (rec.kind === 'num') return true
  if (rec.kind === 'expr') {
    if (typeof rec.a !== 'number' || !Number.isInteger(rec.a) || rec.a < 1 || rec.a > CROC_MAX) return false
    if (typeof rec.b !== 'number' || !Number.isInteger(rec.b) || rec.b < 1 || rec.b > CROC_MAX) return false
    if (rec.op === '+') return rec.a + rec.b === rec.value
    if (rec.op === '-') return rec.a - rec.b === rec.value
  }
  return false
}

export function isCrocProblem(problem: unknown): problem is CrocProblem {
  if (!problem || typeof problem !== 'object') return false
  const rec = problem as Record<string, unknown>
  if (!isValidCrocSide(rec.left) || !isValidCrocSide(rec.right)) return false
  if (rec.left.kind === 'num' && rec.right.kind === 'num' && rec.left.value === rec.right.value) {
    return false
  }
  return rec.answer === compareValues(rec.left.value, rec.right.value)
}

function sideSig(side: CrocSide): string {
  return side.kind === 'num' ? `n${side.value}` : `${side.a}${side.op}${side.b}`
}

function parseSideSig(raw: string): CrocSide | null {
  const numMatch = /^n(\d{1,2})$/.exec(raw)
  if (numMatch) {
    const value = Number(numMatch[1])
    const side: CrocSide = { kind: 'num', value }
    return isValidCrocSide(side) ? side : null
  }
  const exprMatch = /^(\d{1,2})([+-])(\d{1,2})$/.exec(raw)
  if (!exprMatch) return null
  const a = Number(exprMatch[1])
  const op = exprMatch[2] as Op
  const b = Number(exprMatch[3])
  const value = op === '+' ? a + b : a - b
  const side: CrocSide = { kind: 'expr', a, op, b, value }
  return isValidCrocSide(side) ? side : null
}

export function crocKey(problem: CrocProblem): string {
  return `${sideSig(problem.left)}_${sideSig(problem.right)}`
}

export function parseCrocKey(key: string): CrocProblem | null {
  const parts = key.split('_')
  if (parts.length !== 2) return null
  const left = parseSideSig(parts[0]!)
  const right = parseSideSig(parts[1]!)
  if (!left || !right) return null
  const problem: CrocProblem = { left, right, answer: compareValues(left.value, right.value) }
  return isCrocProblem(problem) ? problem : null
}

function crocMatchesMode(problem: CrocProblem, mode: Mode): boolean {
  if (mode === 'mix') return true
  const needOp: Op = mode === 'add' ? '+' : '-'
  if (problem.left.kind === 'expr' && problem.left.op !== needOp) return false
  if (problem.right.kind === 'expr' && problem.right.op !== needOp) return false
  return true
}

function makeExprForValue(value: number, mode: Mode, rng: () => number): CrocSide {
  const ops: Op[] = []
  if ((mode === 'add' || mode === 'mix') && value >= 2) ops.push('+')
  if ((mode === 'sub' || mode === 'mix') && value <= CROC_MAX - 1) ops.push('-')
  if (ops.length === 0) return { kind: 'num', value }
  const op = shuffle(ops, rng)[0]!
  if (op === '+') {
    const aChoices: number[] = []
    for (let a = 1; a < value; a += 1) aChoices.push(a)
    const a = shuffle(aChoices, rng)[0]!
    return { kind: 'expr', a, op: '+', b: value - a, value }
  }
  const aChoices: number[] = []
  for (let a = value + 1; a <= CROC_MAX; a += 1) aChoices.push(a)
  const a = shuffle(aChoices, rng)[0]!
  return { kind: 'expr', a, op: '-', b: a - value, value }
}

function pickValuesForSign(
  sign: CrocSign,
  mode: Mode,
  rng: () => number,
  difficulty: DifficultyLevel,
): [number, number] {
  if (sign === '=') {
    const minVal = mode === 'add' ? 2 : 1
    const maxVal = mode === 'sub' ? 9 : 10
    const pool: number[] = []
    for (let v = minVal; v <= maxVal; v += 1) pool.push(v)
    const val = shuffle(pool, rng)[0]!
    return [val, val]
  }
  const minGap = difficulty === 1 ? 2 : 1
  const maxGap = difficulty === 3 ? 2 : 4
  const pairs: [number, number][] = []
  for (let l = CROC_MIN; l <= CROC_MAX; l += 1) {
    for (let r = CROC_MIN; r <= CROC_MAX; r += 1) {
      const diff = sign === '>' ? l - r : r - l
      if (diff >= minGap && diff <= maxGap) pairs.push([l, r])
    }
  }
  return shuffle(pairs, rng)[0]!
}

function problemSig(p: CrocProblem): string {
  return `${sideSig(p.left)}_${p.answer}_${sideSig(p.right)}`
}

/** 生成一局 10 题小鳄鱼比大小：兼顾 ＞、＝、＜ 三种结果与算式/数字比较，遵循加减模式设置。 */
export function makeCrocRound(
  mode: Mode = 'mix',
  rng: () => number = Math.random,
  count = ROUND_SIZE,
  missedKeys: readonly string[] = [],
  difficulty: DifficultyLevel = DEFAULT_DIFFICULTY,
): CrocProblem[] {
  const out: CrocProblem[] = []
  const seen = new Set<string>()
  const seedCap = Math.min(3, Math.max(1, count - 2))

  for (const raw of missedKeys) {
    if (out.length >= seedCap) break
    const parsed = parseCrocKey(raw)
    if (!parsed || !crocMatchesMode(parsed, mode)) continue
    const sig = problemSig(parsed)
    if (seen.has(sig)) continue
    seen.add(sig)
    out.push(parsed)
  }

  const baseSigns: CrocSign[] =
    difficulty === 3
      ? ['>', '>', '>', '<', '<', '<', '=', '=', '=']
      : ['>', '>', '>', '<', '<', '<', '=', '=']
  const extraPool: CrocSign[] = ['>', '<', '=']
  while (baseSigns.length < count) {
    baseSigns.push(extraPool[Math.floor(rng() * extraPool.length)]!)
  }
  const need = Math.max(0, count - out.length)
  const signs = shuffle(baseSigns.slice(0, count), rng).slice(0, need)

  for (let i = 0; i < signs.length; i += 1) {
    const targetSign = signs[i]!
    let built: CrocProblem | null = null

    for (let tries = 0; tries < 30; tries += 1) {
      const [lv, rv] = pickValuesForSign(targetSign, mode, rng, difficulty)
      const roll = rng()
      let left: CrocSide
      let right: CrocSide
      if (targetSign === '=') {
        left = makeExprForValue(lv, mode, rng)
        const bothExprChance = difficulty === 1 ? 0 : difficulty === 3 ? 0.75 : 0.45
        right = roll < bothExprChance ? makeExprForValue(rv, mode, rng) : { kind: 'num', value: rv }
        if (left.kind === 'num' && right.kind === 'num') {
          left = makeExprForValue(Math.max(2, Math.min(9, lv)), 'mix', rng)
          right = { kind: 'num', value: left.value }
        }
        if (sideSig(left) === sideSig(right)) {
          right = { kind: 'num', value: left.value }
        }
      } else if (difficulty === 1) {
        if (roll < 0.5) {
          left = makeExprForValue(lv, mode, rng)
          right = { kind: 'num', value: rv }
        } else {
          left = { kind: 'num', value: lv }
          right = makeExprForValue(rv, mode, rng)
        }
      } else if (difficulty === 3 && roll < 0.65) {
        left = makeExprForValue(lv, mode, rng)
        right = makeExprForValue(rv, mode, rng)
      } else if (roll < 0.42) {
        left = makeExprForValue(lv, mode, rng)
        right = { kind: 'num', value: rv }
      } else if (roll < 0.84) {
        left = { kind: 'num', value: lv }
        right = makeExprForValue(rv, mode, rng)
      } else {
        left = makeExprForValue(lv, mode, rng)
        right = makeExprForValue(rv, mode, rng)
      }
      const candidate: CrocProblem = {
        left,
        right,
        answer: compareValues(left.value, right.value),
      }
      const sig = problemSig(candidate)
      if (!seen.has(sig) && isCrocProblem(candidate)) {
        built = candidate
        seen.add(sig)
        break
      }
    }

    if (!built) {
      const fallbackLeft: CrocSide = { kind: 'expr', a: 3, op: '+', b: 4, value: 7 }
      const fallbackRight: CrocSide = { kind: 'num', value: 6 }
      built = { left: fallbackLeft, right: fallbackRight, answer: '>' }
    }
    out.push(built)
  }

  return shuffle(out, rng)
}
