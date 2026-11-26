import { defineConfig } from '@playwright/test';

// Run the API (npm run dev in /server, seeded) and the client (npm run dev in /client) first,
// or set E2E_BASE_URL to a running deployment.
export default defineConfig({
  testDir: './e2e',
  timeout: 30000,
  retries: 0,
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:5173',
    trace: 'retain-on-failure',
  },
});
