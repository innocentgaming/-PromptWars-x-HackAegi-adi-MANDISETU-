import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  retries: 0,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: 'node apps/api/dist/server.js',
      url: 'http://127.0.0.1:4000/health',
      reuseExistingServer: false,
      env: {
        NODE_ENV: 'production',
        PORT: '4000',
        HOST: '127.0.0.1',
        CORS_ORIGIN: 'http://127.0.0.1:4173',
        DATABASE_URL: 'file:./dev.db',
        JWT_SECRET: 'e2e-playwright-secret-minimum-32-chars-2026',
        GEMINI_API_KEY: '',
      },
    },
    {
      command: 'npx --workspace=@mandisetu/web vite preview --host 127.0.0.1 --port 4173',
      url: 'http://127.0.0.1:4173/',
      reuseExistingServer: false,
    },
  ],
});
