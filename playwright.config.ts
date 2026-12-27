import { existsSync } from 'node:fs'
import { defineConfig } from '@playwright/test'

const systemChrome = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) =>
  existsSync(p),
)

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  retries: 0,
  use: {
    baseURL: 'http://127.0.0.1:4173/idea10_nb_math/',
    headless: true,
    viewport: { width: 412, height: 915 },
    launchOptions:
      systemChrome && !process.env.PLAYWRIGHT_USE_BUNDLED ? { executablePath: systemChrome } : {},
  },
  webServer: {
    command: 'npx vite preview --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173/idea10_nb_math/',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
})
