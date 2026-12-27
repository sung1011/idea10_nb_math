// 家长乘法锁：设置重置与护眼「再玩一会儿」共用。

export type ParentLock = { a: number; b: number }

export function rollParentLock(rng: () => number = Math.random): ParentLock {
  return {
    a: 6 + Math.floor(rng() * 4),
    b: 4 + Math.floor(rng() * 6),
  }
}

export function parentLockPassed(lock: ParentLock, input: string): boolean {
  const parsed = Number(input.trim())
  return input.trim() !== '' && Number.isInteger(parsed) && parsed === lock.a * lock.b
}
