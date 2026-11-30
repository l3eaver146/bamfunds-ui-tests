import { expect } from '@playwright/test';
import { ANNOTATION, Button } from '@framework';
import { seedForTest } from '../../../src/framework/data/test-seed';
import { WRITE_ORIGIN } from '../support/fake-server';
import { loggedLines } from '../support/logged-lines';
import { test } from '../support/offline-test';
import { PageScript } from '../support/page-script';

/** A made-up statistics service, for the telemetry rule. */
const STATS_ORIGIN = 'https://stats.invalid';

/** A made-up site of somebody else, for example a video player that a page shows. No rule names it. */
const OTHER_ORIGIN = 'https://video.invalid';

test.describe('The testLog fixture', () => {
  /** Only one line: the log is new for every test, so it has no lines of the tests that ran before in this worker. */
  test('starts the log of every test with the title of that test, and with nothing else', ({ testLog }, testInfo) => {
    expect(loggedLines(testLog.text())).toEqual([{ level: 'INFO', source: 'TEST', message: `START  ${testInfo.title}` }]);
  });
});

test.describe('The reportWithoutLocalPaths fixture', () => {
  /**
   * The fixture is `auto`: this test does not ask for it, and the path is already short.
   * It starts at the folder `tests`, the same as the path of this file in the report.
   */
  test(
    'changes the full path of the spec file in a declared annotation to a path from the folder of the tests',
    { annotation: { type: 'note', description: 'written in the spec, so Playwright stores the file of the spec with it' } },
    ({}, testInfo) => {
      const declared = testInfo.annotations.find((annotation) => annotation.type === 'note');

      expect(declared?.location?.file).toBe('framework/fixtures/framework-fixtures.spec.ts');
    },
  );
});

test.describe('The report fixture', () => {
  test('writes steps with the source STEP and actions with the source UI into the log of the test', async ({
    page,
    report,
    testLog,
  }) => {
    await page.setContent(`<button onclick="this.textContent = 'Done'">Go</button>`);
    const button = new Button(page.getByRole('button'), 'button "Go"', report);

    await report.step('Start the work', () => button.click());

    await expect(button.locator).toHaveText('Done');
    expect(loggedLines(testLog.text()).slice(1)).toEqual([
      { level: 'INFO', source: 'STEP', message: 'START  1. Start the work' },
      { level: 'INFO', source: 'UI', message: 'Click button "Go"' },
      { level: 'INFO', source: 'STEP', message: 'PASSED 1. Start the work' },
    ]);
  });
});

test.describe('The report fixture with the option stepScreenshots "every-step"', () => {
  test.use({ stepScreenshots: 'every-step' });

  test('attaches a picture of a passed step to the test', async ({ page, report }, testInfo) => {
    await page.setContent('<h1>Home</h1>');

    await report.step('Open the home page', () => Promise.resolve());

    expect(testInfo.attachments.map((attachment) => attachment.name)).toEqual(['01 Open the home page.jpg']);
  });
});

test.describe('The report fixture with the option stepScreenshots "failed-step"', () => {
  test.use({ stepScreenshots: 'failed-step' });

  test('attaches no picture of a passed step, and attaches the picture of a failed one', async ({ page, report }, testInfo) => {
    await page.setContent('<h1>Home</h1>');

    await report.step('Open the home page', () => Promise.resolve());
    await expect(report.step('Find the card', () => Promise.reject(new Error('No card')))).rejects.toThrow('No card');

    expect(testInfo.attachments.map((attachment) => attachment.name)).toEqual(['02 Find the card.jpg']);
  });
});

test.describe('The testDataSeed fixture', () => {
  test.use({ dataSeed: 7 });

  /** The full name has the file and the groups in it, so two tests with the same title still get different data. */
  test('makes the seed from the seed of the run and the full name of the test', ({ testDataSeed }, testInfo) => {
    expect(testDataSeed).toBe(seedForTest(7, testInfo.titlePath.join(' > ')));
    expect(testDataSeed).not.toBe(seedForTest(7, testInfo.title));
  });

  test('writes the two seeds into the annotation "data-seed", so a failed test can run again with the same data', ({
    testDataSeed,
  }, testInfo) => {
    expect(testInfo.annotations).toContainEqual({
      type: 'data-seed',
      description: `run seed 7, test seed ${String(testDataSeed)}`,
    });
  });

  test('adds no annotation to a test that does not ask for random data', ({}, testInfo) => {
    expect(testInfo.annotations.filter((annotation) => annotation.type === ANNOTATION.dataSeed)).toEqual([]);
  });
});

test.describe('The writeGuard fixture', () => {
  test.use({
    writeGuardRules: {
      site: [/^https:\/\/blocked\.invalid\//],
      telemetry: [/^https:\/\/stats\.invalid\//],
      pageLoad: [/^https:\/\/blocked\.invalid\/token$/],
    },
  });

  test('guards a test that never asked for it, with the rules of the project, and writes to the log of the test', async ({
    page,
    server,
    testLog,
  }) => {
    const result = await new PageScript(page).send('POST', `${STATS_ORIGIN}/collect`);

    expect(result).toBe('failed');
    expect(server.requestsTo(STATS_ORIGIN)).toEqual([]);
    expect(loggedLines(testLog.text()).slice(1)).toEqual([
      { level: 'INFO', source: 'NET', message: `Dropped a telemetry request: POST ${STATS_ORIGIN}/collect` },
    ]);
  });

  test('gives the test the same guard that watches the page, and a write that the rules explain does not fail the test', async ({
    page,
    server,
    writeGuard,
  }) => {
    const result = await new PageScript(page).send('POST', `${WRITE_ORIGIN}/token`);

    expect(result).toBe('failed');
    expect(server.requestsTo(WRITE_ORIGIN)).toEqual([]);
    expect(writeGuard.pageLoadWrites()).toEqual([{ method: 'POST', url: `${WRITE_ORIGIN}/token` }]);
    expect(writeGuard.unexpectedWrites()).toEqual([]);
  });

  // The proof is the result of the test itself: the guard checks the stopped writes after the body, and the test stays green.
  test('stops a write to another site, and does not fail the test for it', async ({ page, server, testLog }) => {
    const result = await new PageScript(page).send('POST', `${OTHER_ORIGIN}/report?video=7`);

    expect(result).toBe('failed');
    expect(server.requestsTo(OTHER_ORIGIN)).toEqual([]);
    expect(loggedLines(testLog.text()).slice(1)).toEqual([
      { level: 'INFO', source: 'NET', message: `Stopped a write request to another site: POST ${OTHER_ORIGIN}/report` },
    ]);
  });
});
