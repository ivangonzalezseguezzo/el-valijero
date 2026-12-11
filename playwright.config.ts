import { defineConfig } from '@playwright/test'

// Usa el Edge o Chrome instalado (PW_CHANNEL=chrome o chromium para cambiarlo): no hace falta descargar navegadores.
export default defineConfig({
  testDir: 'tests/e2e',
  reporter: 'list',
  use: {
    baseURL: process.env.DEMO_URL ?? 'http://localhost:4173',
    channel: process.env.PW_CHANNEL ?? 'msedge',
    locale: 'es-AR',
    viewport: { width: 390, height: 844 },
  },
})
