import { describe, expect, it, vi } from 'vitest'
import { OFFLINE_CACHE_PREFIX, precacheList, registerOfflineCache, serviceWorkerSource } from './offlineCache'

const BASE = '/idea10_nb_math/'
const ORIGIN = 'https://sung1011.github.io'

type Listener = (event: any) => void

type FakeResponse = { ok: boolean; type: string; body: string; clone(): FakeResponse }

function fakeResponse(body: string, ok = true): FakeResponse {
  return {
    ok,
    type: 'basic',
    body,
    clone() {
      return fakeResponse(body, ok)
    },
  }
}

/** 在内存里跑生成的 sw.js：伪造 self / caches / fetch，验证缓存策略。 */
function bootWorker(options: { files: string[]; online: () => boolean; existingCaches?: string[] }) {
  const listeners = new Map<string, Listener>()
  const stores = new Map<string, Map<string, FakeResponse>>()
  for (const name of options.existingCaches ?? []) stores.set(name, new Map())
  const keyOf = (req: any) =>
    typeof req === 'string' ? req : new URL(req.url).pathname + new URL(req.url).search
  const openStore = (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map())
    const map = stores.get(name)!
    return {
      async addAll(urls: string[]) {
        for (const url of urls) map.set(url, fakeResponse(`precache:${url}`))
      },
      async put(req: any, res: FakeResponse) {
        map.set(keyOf(req), res)
      },
      async match(req: any) {
        return map.get(keyOf(req))
      },
    }
  }
  const caches = {
    open: async (name: string) => openStore(name),
    keys: async () => [...stores.keys()],
    delete: async (name: string) => stores.delete(name),
    match: async (req: any) => {
      for (const map of stores.values()) {
        const hit = map.get(keyOf(req))
        if (hit) return hit
      }
      return undefined
    },
  }
  const fetchImpl = vi.fn(async (req: any) => {
    if (!options.online()) throw new TypeError('offline')
    return fakeResponse(`network:${keyOf(req)}`)
  })
  const self = {
    location: { origin: ORIGIN },
    addEventListener: (type: string, fn: Listener) => listeners.set(type, fn),
    skipWaiting: vi.fn(async () => undefined),
    clients: { claim: vi.fn(async () => undefined) },
  }
  const source = serviceWorkerSource({
    version: '9.9.9',
    buildId: 'abc123',
    base: BASE,
    files: options.files,
  })
  new Function('self', 'caches', 'fetch', source)(self, caches, fetchImpl)

  async function lifecycle(type: 'install' | 'activate') {
    let pending: Promise<unknown> = Promise.resolve()
    listeners.get(type)!({ waitUntil: (p: Promise<unknown>) => (pending = p) })
    await pending
  }

  async function request(
    path: string,
    mode: 'navigate' | 'no-cors' = 'no-cors',
    method = 'GET',
  ): Promise<any> {
    let responded: Promise<any> | null = null
    listeners.get('fetch')!({
      request: { url: `${ORIGIN}${path}`, method, mode },
      respondWith: (p: Promise<any>) => (responded = p),
    })
    return responded ? await responded : null
  }

  return { stores, fetchImpl, self, lifecycle, request }
}

describe('precacheList', () => {
  it('maps index.html to the site root and skips sw.js, versions.json and source maps', () => {
    expect(
      precacheList(BASE, [
        'index.html',
        'assets/index-abc.js',
        'assets/index-abc.js.map',
        'sw.js',
        'versions.json',
        'icons/icon-192.png',
        './stickers/sticker-bear.svg',
      ]),
    ).toEqual([
      BASE,
      `${BASE}assets/index-abc.js`,
      `${BASE}icons/icon-192.png`,
      `${BASE}stickers/sticker-bear.svg`,
    ])
  })

  it('normalizes a base without slashes', () => {
    expect(precacheList('idea10_nb_math', ['a.css'])).toEqual([BASE, `${BASE}a.css`])
  })
})

describe('serviceWorkerSource', () => {
  const files = ['index.html', 'assets/app-1.js', 'icons/icon-192.png', 'versions.json']

  it('precaches every built file on install and activates immediately', async () => {
    const worker = bootWorker({ files, online: () => true })
    await worker.lifecycle('install')
    const store = worker.stores.get(`${OFFLINE_CACHE_PREFIX}9.9.9-abc123`)!
    expect([...store.keys()].sort()).toEqual([BASE, `${BASE}assets/app-1.js`, `${BASE}icons/icon-192.png`])
    expect(worker.self.skipWaiting).toHaveBeenCalled()
  })

  it('deletes only its own outdated caches on activate', async () => {
    const worker = bootWorker({
      files,
      online: () => true,
      existingCaches: [`${OFFLINE_CACHE_PREFIX}0.0.1-old`, 'someone-else'],
    })
    await worker.lifecycle('install')
    await worker.lifecycle('activate')
    expect([...worker.stores.keys()].sort()).toEqual([`${OFFLINE_CACHE_PREFIX}9.9.9-abc123`, 'someone-else'])
    expect(worker.self.clients.claim).toHaveBeenCalled()
  })

  it('serves hashed assets cache-first without touching the network', async () => {
    const worker = bootWorker({ files, online: () => true })
    await worker.lifecycle('install')
    const res = await worker.request(`${BASE}assets/app-1.js`)
    expect(res.body).toBe(`precache:${BASE}assets/app-1.js`)
    expect(worker.fetchImpl).not.toHaveBeenCalled()
  })

  it('loads navigations from the network when online and falls back to the cached shell offline', async () => {
    let online = true
    const worker = bootWorker({ files, online: () => online })
    await worker.lifecycle('install')
    const fresh = await worker.request(`${BASE}?reload=1`, 'navigate')
    expect(fresh.body).toBe(`network:${BASE}?reload=1`)
    online = false
    const cached = await worker.request(`${BASE}`, 'navigate')
    expect(cached.body).toBe(`network:${BASE}?reload=1`)
  })

  it('never intercepts versions.json, other origins or non-GET requests', async () => {
    const worker = bootWorker({ files, online: () => true })
    await worker.lifecycle('install')
    expect(await worker.request(`${BASE}versions.json?t=1`)).toBeNull()
    expect(await worker.request('/other-app/index.js')).toBeNull()
    expect(await worker.request(`${BASE}assets/app-1.js`, 'no-cors', 'POST')).toBeNull()
  })
})

describe('registerOfflineCache', () => {
  it('registers sw.js under the app scope bypassing the HTTP cache', async () => {
    const register = vi.fn(async () => ({}))
    await expect(
      registerOfflineCache({ base: BASE, enabled: true, nav: { serviceWorker: { register } } }),
    ).resolves.toBe(true)
    expect(register).toHaveBeenCalledWith(`${BASE}sw.js`, { scope: BASE, updateViaCache: 'none' })
  })

  it('skips quietly when disabled, unsupported or failing', async () => {
    const register = vi.fn(async () => {
      throw new Error('blocked')
    })
    await expect(
      registerOfflineCache({ base: BASE, enabled: false, nav: { serviceWorker: { register } } }),
    ).resolves.toBe(false)
    expect(register).not.toHaveBeenCalled()
    await expect(registerOfflineCache({ base: BASE, enabled: true, nav: {} })).resolves.toBe(false)
    await expect(registerOfflineCache({ base: BASE, enabled: true, nav: null })).resolves.toBe(false)
    await expect(
      registerOfflineCache({ base: BASE, enabled: true, nav: { serviceWorker: { register } } }),
    ).resolves.toBe(false)
  })
})
