import { defineConfig } from '@playwright/test'
const baseURL = 'http://127.0.0.1:3410'
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  timeout: 40000,
  workers: 2,
  retries: 0,
  use: {
    baseURL,
    reducedMotion: 'reduce',
    browserName: 'chromium',
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH || undefined,
    },
  },
  webServer: {
    command: 'npm run start -- -H 127.0.0.1 -p 3410',
    url: baseURL,
    reuseExistingServer: false,
    env: {
      MERCADO_PAGO_ACCESS_TOKEN: '',
      MERCADO_PAGO_COLLECTOR_ID: '',
      MERCADO_PAGO_WEBHOOK_SECRET: '',
      DATABASE_URL: '',
    },
  },
})
