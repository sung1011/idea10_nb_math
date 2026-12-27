// 离线缓存：构建时由 vite 插件生成 sw.js（预缓存全部产物），运行时只在生产环境注册。
// 策略：
// - 页面导航（index.html）网络优先，4 秒超时或断网回落缓存，保证「更新」按钮拿到新版本；
// - 带哈希的 JS/CSS 与图标、贴纸等静态资源缓存优先；
// - versions.json 永远直连网络（更新提示依赖它，断网时由调用方静默忽略）。

export const OFFLINE_CACHE_PREFIX = 'idea10nb-offline-'
export const SW_FILE = 'sw.js'
export const NAVIGATE_TIMEOUT_MS = 4000

const SKIP_FILES = new Set([SW_FILE, 'versions.json'])

function normalizeBase(base: string): string {
  let out = base.trim() || '/'
  if (!out.startsWith('/')) out = `/${out}`
  if (!out.endsWith('/')) out = `${out}/`
  return out
}

/** 把构建产物相对路径转成预缓存 URL 列表：index.html 映射为站点根，跳过 sw.js / versions.json / sourcemap。 */
export function precacheList(base: string, files: readonly string[]): string[] {
  const root = normalizeBase(base)
  const out = new Set<string>([root])
  for (const raw of files) {
    const file = raw.replace(/\\/g, '/').replace(/^\.?\/+/, '')
    if (!file || file.endsWith('.map') || SKIP_FILES.has(file)) continue
    if (file === 'index.html') continue
    out.add(`${root}${file}`)
  }
  return [...out].sort()
}

export function serviceWorkerSource(options: {
  version: string
  buildId: string
  base: string
  files: readonly string[]
}): string {
  const base = normalizeBase(options.base)
  const cacheName = `${OFFLINE_CACHE_PREFIX}${options.version}-${options.buildId}`
  const precache = precacheList(base, options.files)
  return `/* 一起算 离线缓存 v${options.version} (${options.buildId}) — 构建自动生成，请勿手改 */
const PREFIX = ${JSON.stringify(OFFLINE_CACHE_PREFIX)}
const CACHE = ${JSON.stringify(cacheName)}
const BASE = ${JSON.stringify(base)}
const PRECACHE = ${JSON.stringify(precache)}
const NAVIGATE_TIMEOUT_MS = ${NAVIGATE_TIMEOUT_MS}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key.startsWith(PREFIX) && key !== CACHE).map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

async function networkFirst(request) {
  const cache = await caches.open(CACHE)
  const network = fetch(request).then((response) => {
    if (response && response.ok) cache.put(BASE, response.clone())
    return response
  })
  network.catch(() => undefined)
  try {
    return await Promise.race([
      network,
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), NAVIGATE_TIMEOUT_MS)),
    ])
  } catch (error) {
    const cached = await cache.match(BASE)
    if (cached) return cached
    return network
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request)
  if (cached) return cached
  const response = await fetch(request)
  if (response && response.ok && response.type === 'basic') {
    const cache = await caches.open(CACHE)
    cache.put(request, response.clone())
  }
  return response
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return
  if (url.pathname.endsWith('/versions.json') || url.pathname.endsWith('/${SW_FILE}')) return
  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request))
    return
  }
  event.respondWith(cacheFirst(request))
})
`
}

export type ServiceWorkerHost = {
  serviceWorker?: {
    register(url: string, options?: RegistrationOptions): Promise<unknown>
  }
}

/** 生产环境注册离线缓存；不支持或注册失败时静默跳过，不影响正常使用。 */
export async function registerOfflineCache(options: {
  base: string
  enabled: boolean
  nav?: ServiceWorkerHost | null
}): Promise<boolean> {
  if (!options.enabled) return false
  const nav = options.nav !== undefined ? options.nav : typeof navigator !== 'undefined' ? navigator : null
  if (!nav || !nav.serviceWorker) return false
  const base = normalizeBase(options.base)
  try {
    await nav.serviceWorker.register(`${base}${SW_FILE}`, { scope: base, updateViaCache: 'none' })
    return true
  } catch {
    return false
  }
}
