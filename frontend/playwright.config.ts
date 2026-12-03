import { defineConfig, devices } from '@playwright/test';

/**
 * Tests de bout en bout sur la pile complète (PostgreSQL + API Spring + Angular).
 * La pile doit tourner et la base doit être vide : `docker compose up` puis `npm run e2e`.
 * Adresse de l’application : E2E_BASE_URL (par défaut http://localhost:4200).
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  use: {
    baseURL: process.env['E2E_BASE_URL'] ?? 'http://localhost:4200',
    trace: 'off',
    locale: 'fr-FR',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
