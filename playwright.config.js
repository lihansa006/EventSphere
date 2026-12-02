import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:5217';
const apiURL = 'http://127.0.0.1:4401';

export default defineConfig({
  testDir: './tests/e2e',
  workers: 1,
  use: { baseURL, trace: 'retain-on-failure' },
  webServer: [
    {
      command: 'node tests/e2e/serve-mock.js',
      url: `${apiURL}/v1/events`,
      env: { MOCK_FAIL_MODE: '' },
      reuseExistingServer: false,
    },
    {
      command: 'npm run dev --workspace frontend -- --host 127.0.0.1 --port 5217 --strictPort',
      url: baseURL,
      env: { VITE_AUTH_MODE: 'mock', VITE_API_BASE_URL: apiURL },
      reuseExistingServer: false,
    },
  ],
});
