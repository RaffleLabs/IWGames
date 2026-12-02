import { defineConfig } from '@playwright/test';

// Software WebGL so the Pixi games render in headless Chrome, locally and in CI.
const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const mobile = { hasTouch: true, isMobile: true, deviceScaleFactor: 1 };

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  fullyParallel: true,
  workers: 2,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  snapshotPathTemplate: 'e2e/__screenshots__/{arg}{ext}',
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.02, animations: 'disabled' } },
  use: {
    baseURL: 'http://localhost:4173',
    // PW_CHROME points at an installed Chrome when Playwright's own download is not available.
    launchOptions: { executablePath: process.env.PW_CHROME || undefined, args },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'pnpm --filter playground build && pnpm --filter playground preview',
    url: 'http://localhost:4173',
    reuseExistingServer: !!process.env.PW_REUSE,
    timeout: 180_000,
  },
  projects: [
    // Everything runs at an iPhone-sized viewport...
    { name: 'iphone', testIgnore: /perf\.spec/, use: { viewport: { width: 390, height: 844 }, ...mobile } },
    // ...and every game and mode is played again on an Android-sized viewport and on desktop.
    {
      name: 'android',
      testMatch: /viewports\.spec/,
      use: { viewport: { width: 412, height: 915 }, ...mobile },
    },
    { name: 'desktop', testMatch: /viewports\.spec/, use: { viewport: { width: 1280, height: 800 } } },
    // Frame rate and load time need the machine to themselves: `pnpm perf` runs this with one worker.
    {
      name: 'perf',
      testMatch: /perf\.spec/,
      use: { viewport: { width: 390, height: 844 }, ...mobile, deviceScaleFactor: 2 },
    },
  ],
});
