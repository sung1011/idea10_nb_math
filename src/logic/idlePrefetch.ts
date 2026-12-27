// 首屏空闲后依次预取其余玩法分包：首次切换玩法不再等网络，也让离线缓存尽早就绪。

export type IdleScheduler = (run: () => void) => () => void

type IdleHost = {
  requestIdleCallback?: (cb: () => void, options?: { timeout: number }) => number
  cancelIdleCallback?: (id: number) => void
  setTimeout: (cb: () => void, ms: number) => number
  clearTimeout: (id: number) => void
}

export const IDLE_FALLBACK_MS = 1200
export const IDLE_TIMEOUT_MS = 3000

export function browserIdleScheduler(host: IdleHost = window as unknown as IdleHost): IdleScheduler {
  return (run) => {
    if (typeof host.requestIdleCallback === 'function') {
      const id = host.requestIdleCallback(run, { timeout: IDLE_TIMEOUT_MS })
      return () => host.cancelIdleCallback?.(id)
    }
    const id = host.setTimeout(run, IDLE_FALLBACK_MS)
    return () => host.clearTimeout(id)
  }
}

/** 用户开启「省流量」时不预取。 */
export function prefersSaveData(nav: unknown = typeof navigator !== 'undefined' ? navigator : null): boolean {
  const connection = (nav as { connection?: { saveData?: boolean } } | null)?.connection
  return connection?.saveData === true
}

/**
 * 每次空闲只加载一个分包，加载失败静默跳过；返回取消函数（组件卸载时调用）。
 */
export function scheduleIdlePrefetch(
  loaders: ReadonlyArray<() => Promise<unknown>>,
  options: { schedule?: IdleScheduler; saveData?: boolean } = {},
): () => void {
  if (options.saveData ?? prefersSaveData()) return () => undefined
  const schedule = options.schedule ?? browserIdleScheduler()
  let index = 0
  let cancelled = false
  let cancelPending: () => void = () => undefined

  function next() {
    if (cancelled || index >= loaders.length) return
    cancelPending = schedule(() => {
      if (cancelled) return
      const load = loaders[index++]
      Promise.resolve()
        .then(load)
        .catch(() => undefined)
        .then(next)
    })
  }

  next()
  return () => {
    cancelled = true
    cancelPending()
  }
}
