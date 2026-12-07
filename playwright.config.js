import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: './e2e', testIgnore: ['auth.spec.js', 'isolation.spec.js', 'lists.spec.js', 'lifecycle.spec.js', 'failures.spec.js'], fullyParallel: false, workers: 1, retries: 0,
  outputDir: 'test-results/general-artifacts',
  reporter: [['list'], ['json', { outputFile: 'test-results/browser-results.json' }]],
  use: { baseURL: 'http://127.0.0.1:4173', trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: [{
    command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173', reuseExistingServer: false, timeout: 30000,
  }, {
    command: 'npm run dev -- --port 5174',
    url: 'http://127.0.0.1:5174/e2e/fixtures/providers.html', reuseExistingServer: false, timeout: 30000,
  }],
});
