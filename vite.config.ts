import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import vue from '@vitejs/plugin-vue'
import type { Plugin, ResolvedConfig } from 'vite'
import { defineConfig } from 'vitest/config'
import { SW_FILE, serviceWorkerSource } from './src/logic/offlineCache'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
  version: string
}

function listFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...listFiles(full))
    else out.push(full)
  }
  return out
}

/** 构建结束后扫描 dist，生成预缓存全部产物的 sw.js，实现首次打开后断网可用。 */
function offlineCachePlugin(version: string): Plugin {
  let config: ResolvedConfig
  return {
    name: 'idea10-offline-cache',
    apply: 'build',
    configResolved(resolved) {
      config = resolved
    },
    closeBundle() {
      const outDir = resolve(config.root, config.build.outDir)
      const files = listFiles(outDir)
        .map((file) => relative(outDir, file).split('\\').join('/'))
        .filter((file) => file !== SW_FILE)
        .sort()
      const hash = createHash('sha256')
      for (const file of files) {
        hash.update(file)
        hash.update(readFileSync(join(outDir, file)))
      }
      const buildId = hash.digest('hex').slice(0, 10)
      writeFileSync(
        join(outDir, SW_FILE),
        serviceWorkerSource({ version, buildId, base: config.base, files }),
      )
    },
  }
}

export default defineConfig({
  base: '/idea10_nb_math/',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [vue(), offlineCachePlugin(pkg.version)],
  server: {
    host: true,
    port: 5173,
  },
  test: {
    environment: 'happy-dom',
    include: ['src/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**'],
      exclude: ['src/**/*.test.ts', 'src/main.ts', 'src/vite-env.d.ts'],
      reporter: ['text-summary', 'text'],
      thresholds: {
        branches: 85,
      },
    },
  },
})
