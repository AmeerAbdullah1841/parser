// End-to-end tests: a real browser clicks through the real app.
// Run with: npm run test:e2e
//
// The app runs on its own ports with a throwaway in-memory database and the fake AI
// (GROQ_MOCK=1), so tests never touch real data or spend API credits.
import { defineConfig, devices } from '@playwright/test';

const API_PORT = 3101;
const WEB_PORT = 5174;

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'node server/dev.js',
      url: `http://localhost:${API_PORT}/api/health`,
      env: { PORT: String(API_PORT), JWT_SECRET: 'e2e-test-secret', GROQ_MOCK: '1', MONGODB_URI: '', LOCAL_DB: 'memory' },
      timeout: 120_000, // the first run downloads a MongoDB binary
      reuseExistingServer: false,
    },
    {
      command: `npm run dev --workspace client -- --port ${WEB_PORT} --strictPort --bypass-lock`,
      url: `http://localhost:${WEB_PORT}`,
      env: { API_PORT: String(API_PORT) },
      reuseExistingServer: false,
    },
  ],
});
