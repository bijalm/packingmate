import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: './e2e', testMatch: ['auth.spec.js', 'isolation.spec.js', 'lists.spec.js', 'lifecycle.spec.js', 'failures.spec.js'], workers: 1, retries: 0, preserveOutput: 'never',
  outputDir: 'test-results/auth-artifacts',
  reporter: [['list'], ['json', { outputFile: 'test-results/auth-browser-results.json' }]],
  // Synthetic passwords/tokens must not be retained in HTTP traces.
  use: { baseURL: 'http://127.0.0.1:5175', trace: 'off' },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
  ],
  webServer: { command: 'node scripts/serve-auth-test.mjs', url: 'http://127.0.0.1:5175', reuseExistingServer: false, timeout: 30000 },
});
