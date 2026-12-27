import { describe, expect, it, vi } from 'vitest'
import {
  browserIdleScheduler,
  prefersSaveData,
  scheduleIdlePrefetch,
  type IdleScheduler,
} from './idlePrefetch'

function manualScheduler() {
  const queue: Array<() => void> = []
  const schedule: IdleScheduler = (run) => {
    queue.push(run)
    return () => {
      const at = queue.indexOf(run)
      if (at >= 0) queue.splice(at, 1)
    }
  }
  async function tick() {
    const run = queue.shift()
    run?.()
    await new Promise((resolve) => setTimeout(resolve, 0))
  }
  return { schedule, queue, tick }
}

describe('scheduleIdlePrefetch', () => {
  it('loads one chunk per idle slot in order and keeps going after a failure', async () => {
    const calls: string[] = []
    const loaders = [
      vi.fn(async () => calls.push('a')),
      vi.fn(async () => {
        calls.push('b')
        throw new Error('chunk 404')
      }),
      vi.fn(async () => calls.push('c')),
    ]
    const idle = manualScheduler()
    scheduleIdlePrefetch(loaders, { schedule: idle.schedule, saveData: false })
    expect(calls).toEqual([])
    await idle.tick()
    expect(calls).toEqual(['a'])
    await idle.tick()
    await idle.tick()
    expect(calls).toEqual(['a', 'b', 'c'])
    expect(idle.queue).toHaveLength(0)
  })

  it('stops when cancelled', async () => {
    const load = vi.fn(async () => undefined)
    const idle = manualScheduler()
    const cancel = scheduleIdlePrefetch([load, load], { schedule: idle.schedule, saveData: false })
    await idle.tick()
    cancel()
    await idle.tick()
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('does nothing in save-data mode', () => {
    const load = vi.fn(async () => undefined)
    const idle = manualScheduler()
    scheduleIdlePrefetch([load], { schedule: idle.schedule, saveData: true })
    expect(idle.queue).toHaveLength(0)
  })
})

describe('browserIdleScheduler', () => {
  it('prefers requestIdleCallback with a timeout', () => {
    const requestIdleCallback = vi.fn(() => 7)
    const cancelIdleCallback = vi.fn()
    const run = () => undefined
    const cancel = browserIdleScheduler({
      requestIdleCallback,
      cancelIdleCallback,
      setTimeout: vi.fn(() => 0),
      clearTimeout: vi.fn(),
    })(run)
    expect(requestIdleCallback).toHaveBeenCalledWith(run, { timeout: 3000 })
    cancel()
    expect(cancelIdleCallback).toHaveBeenCalledWith(7)
  })

  it('falls back to setTimeout (Safari)', () => {
    const setTimeoutFn = vi.fn(() => 3)
    const clearTimeoutFn = vi.fn()
    const cancel = browserIdleScheduler({ setTimeout: setTimeoutFn, clearTimeout: clearTimeoutFn })(
      () => undefined,
    )
    expect(setTimeoutFn).toHaveBeenCalledWith(expect.any(Function), 1200)
    cancel()
    expect(clearTimeoutFn).toHaveBeenCalledWith(3)
  })
})

describe('prefersSaveData', () => {
  it('reads navigator.connection.saveData', () => {
    expect(prefersSaveData({ connection: { saveData: true } })).toBe(true)
    expect(prefersSaveData({ connection: { saveData: false } })).toBe(false)
    expect(prefersSaveData({})).toBe(false)
    expect(prefersSaveData(null)).toBe(false)
  })
})
