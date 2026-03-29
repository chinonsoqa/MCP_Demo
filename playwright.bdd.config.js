// @ts-check
const { defineConfig, devices } = require('@playwright/test');
const { defineBddConfig }       = require('playwright-bdd');

/**
 * playwright-bdd config
 * Generates Playwright spec files from Gherkin .feature files.
 * Run:  npx bddgen && npx playwright test --config=playwright.bdd.config.js
 */
const testDir = defineBddConfig({
  features: 'tests/bdd/features/**/*.feature',
  steps:    ['tests/bdd/steps/**/*.steps.js', 'tests/bdd/fixtures/index.js'],
});

module.exports = defineConfig({
  testDir,

  fullyParallel: false,
  retries:       1,
  workers:       1,

  reporter: [
    ['html', { open: 'never', outputFolder: 'reports/bdd-report' }],
    ['list'],
  ],

  use: {
    baseURL: 'https://www.qacar.online',

    // Give the slow site more time (BUG-003 — 13s load time)
    navigationTimeout: 40_000,
    actionTimeout:     15_000,

    screenshot: 'on',
    video:      'on-first-retry',
    trace:      'on-first-retry',

    launchOptions: { slowMo: 400 },
  },

  projects: [
    {
      name: 'chromium',
      use:  { ...devices['Desktop Chrome'] },
    },
  ],
});
