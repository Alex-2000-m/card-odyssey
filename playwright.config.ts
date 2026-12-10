import { defineConfig } from '@playwright/test'

const production = process.env.GAME_URL
export default defineConfig({
  testDir: './e2e',
  workers: 1,
  timeout: 180_000,
  reporter: 'list',
  use: {
    baseURL: production || 'http://127.0.0.1:4173/card-odyssey/',
    reducedMotion: 'reduce',
    channel: process.env.PLAYWRIGHT_CHANNEL,
    viewport: { width: 1440, height: 900 },
  },
  webServer: production
    ? undefined
    : {
        command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
        url: 'http://127.0.0.1:4173/card-odyssey/',
        reuseExistingServer: !process.env.CI,
      },
})
