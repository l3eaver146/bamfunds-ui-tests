import { defineConfig, devices } from '@playwright/test';
import type { FrameworkOptions, StepScreenshots } from './src/framework';
import { COOKIE_NOTICE_ACCEPTED, SITE_URL, siteWriteGuardRules } from './src/site/site-info';

/**
 * Reads a whole number from an environment variable.
 * A missing or empty variable gives the default. Anything else that is not a whole number of at least `min` stops the run
 * with a clear error: `Number('')` would give 0 and `Number('abc')` would give NaN, and both would pass in silence.
 */
function wholeNumberFromEnv(name: string, defaultValue: number, min: number): number {
  const text = process.env[name];
  if (text === undefined || text.trim() === '') {
    return defaultValue;
  }
  const value = Number(text);
  if (!Number.isInteger(value) || value < min) {
    throw new Error(`The environment variable ${name} must be a whole number of at least ${String(min)}, but it is "${text}".`);
  }
  return value;
}

/** Reads a text setting from the environment. A missing or empty variable gives the default. */
function textFromEnv(name: string, defaultValue: string): string {
  const text = process.env[name];
  return text === undefined || text.trim() === '' ? defaultValue : text.trim();
}

/** Reads a setting that has a fixed list of values. A value that is not in the list is an error, not a silent default. */
function choiceFromEnv<Choice extends string>(name: string, choices: readonly Choice[], defaultValue: Choice): Choice {
  const text = textFromEnv(name, defaultValue);
  const choice = choices.find((value) => value === text);
  if (choice === undefined) {
    throw new Error(`The environment variable ${name} must be one of: ${choices.join(', ')}, but it is "${text}".`);
  }
  return choice;
}

// CI systems set CI=true. A missing variable, "CI=false" and "CI=0" mean a run on a person's machine.
const isCI = !['', 'false', '0'].includes(textFromEnv('CI', ''));
// `BASE_URL` lets you point the suite at another environment of the same site.
const baseURL = textFromEnv('BASE_URL', SITE_URL);

export default defineConfig<FrameworkOptions>({
  testDir: './tests',
  outputDir: './test-results',

  // Tests are independent, so they can run in parallel inside one file too.
  fullyParallel: true,

  // The tests run against a live public site, so two workers keep the load on it low.
  // Tests share nothing, so any number works: `WORKERS=8 npx playwright test` for your own environment.
  workers: wholeNumberFromEnv('WORKERS', 2, 1),

  // A forgotten `test.only` must not make CI green by running one test.
  forbidOnly: isCI,

  // No retries by default: the offline tests of the framework have no reason for a second attempt.
  // Only the project "chromium" below gets one, because it talks to a live site (decision 16 in docs/decisions.md).
  retries: 0,

  // Every limit is written here, so nothing depends on a default that can change.
  timeout: 60_000,
  expect: { timeout: 10_000 },

  // Everything a run writes for people goes to `test-report/` (ignored by git).
  reporter: [
    [isCI ? 'github' : 'list'],
    ['html', { outputFolder: './test-report/html', open: 'never' }],
    // The summary of the framework: one Markdown page for the run and one for every test, with the step pictures and the log.
    ['./src/framework/reporting/summary/summary-reporter.ts', { outputFolder: './test-report/summary' }],
  ],

  use: {
    actionTimeout: 10_000,
    navigationTimeout: 30_000,

    // The same language on every machine, so texts do not depend on the system settings.
    locale: 'en-US',

    // A service worker could send requests that the write guard does not see.
    serviceWorkers: 'block',

    // Evidence for a failed test. Every step also gets its own screenshot from `TestReport`.
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',

    // The start number of the random test data. `DATA_SEED=123 npx playwright test` gives other data.
    dataSeed: wholeNumberFromEnv('DATA_SEED', 20261128, 0),

    // A picture of the page after every step. `STEP_SCREENSHOTS=failed-step` keeps only the failed ones.
    stepScreenshots: choiceFromEnv<StepScreenshots>('STEP_SCREENSHOTS', ['every-step', 'failed-step'], 'every-step'),
  },

  projects: [
    {
      // Checks of the framework itself and of the test data. They never open a real site.
      name: 'self-test',
      testDir: './tests',
      testMatch: ['framework/**/*.spec.ts', 'site-data/**/*.spec.ts'],
      use: { ...devices['Desktop Chrome'] },
    },
    {
      // The tests of the site. Desktop size: the header shows the full menu, and submenus open on hover.
      name: 'chromium',
      testDir: './tests/site',
      // One more attempt for a test of the live site. A page load can be slow for a reason that no test controls,
      // and the second attempt starts a new browser. It is never silent: a test that needed it is reported as "flaky",
      // not as "passed", with the error of its failed attempt. `--retries=0` switches it off for a stability check.
      retries: 1,
      use: {
        ...devices['Desktop Chrome'],
        baseURL,
        writeGuardRules: siteWriteGuardRules(baseURL),
        storageState: {
          cookies: [
            {
              ...COOKIE_NOTICE_ACCEPTED,
              domain: new URL(baseURL).hostname,
              path: '/',
              expires: -1,
              httpOnly: false,
              secure: true,
              sameSite: 'Lax',
            },
          ],
          origins: [],
        },
      },
    },
  ],
});
