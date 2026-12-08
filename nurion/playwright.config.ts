import { defineConfig, devices } from 'playwright/test';

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  timeout: 55_000,
  outputDir: 'test-results',
  use: { baseURL: 'http://127.0.0.1:4173', reducedMotion: 'reduce', actionTimeout: 10_000 },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'bun run build && bun run preview --port 4173 --strictPort --host 127.0.0.1',
    url: 'http://127.0.0.1:4173',
    env: { VITE_SUPABASE_URL: 'https://cms.test', VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_mock_cms' },
    reuseExistingServer: false,
  },
});
