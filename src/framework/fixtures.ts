import { test as base } from '@playwright/test';
import { seedForTest } from './data/test-seed';
import { WriteGuard, type WriteGuardRules } from './network/write-guard';
import { makeAnnotationPathsRelative } from './reporting/annotation-paths';
import { ANNOTATION, TEST_LOG_ATTACHMENT } from './reporting/report-contract';
import { TestLog } from './reporting/test-log';
import { TestReport, type StepScreenshots } from './reporting/test-report';

/** A pattern that every address matches. */
const EVERY_ADDRESS = /^/;

/** The settings that a project gives to the framework in `playwright.config.ts`. */
export interface FrameworkOptions {
  /** What the write guard must know about the site under test. */
  writeGuardRules: WriteGuardRules;
  /** The start number of the random test data of the whole run. The same number gives the same data. */
  dataSeed: number;
  /** When a step gets a screenshot: after every step, or only after a failed one. */
  stepScreenshots: StepScreenshots;
}

/** The objects that the framework creates for every test. */
export interface FrameworkFixtures {
  testLog: TestLog;
  report: TestReport;
  writeGuard: WriteGuard;
  /** The seed of the random data of this test. It is made from `dataSeed` and the name of the test. */
  testDataSeed: number;
  /** Gives nothing to a test (`undefined`). It keeps the full paths of this computer out of the report. */
  reportWithoutLocalPaths: undefined;
}

/**
 * The `test` function of the framework.
 *
 * Fixtures are the place where objects are created and connected (the composition root):
 * a class never creates its own log, report or guard, it gets them through its constructor.
 */
export const test = base.extend<FrameworkFixtures & FrameworkOptions>({
  // Until a project gives its own rules, every address counts as the site under test:
  // any stopped write fails the test. This is the strict side, so a forgotten rule cannot hide a write.
  writeGuardRules: [{ site: [EVERY_ADDRESS], telemetry: [], pageLoad: [] }, { option: true }],
  dataSeed: [20261128, { option: true }],
  stepScreenshots: ['every-step', { option: true }],

  testLog: [
    async ({}, use, testInfo) => {
      const log = new TestLog();
      const lifecycle = log.logger('TEST');
      lifecycle.info(`START  ${testInfo.title}`);
      await use(log);
      lifecycle.info(`END    ${testInfo.status ?? 'unknown'}`);
      await testInfo.attach(TEST_LOG_ATTACHMENT, { body: log.text(), contentType: 'text/plain' });
    },
    { box: true },
  ],

  report: [
    async ({ page, testLog, stepScreenshots }, use) => {
      await use(new TestReport(page, testLog.logger('STEP'), testLog.logger('UI'), stepScreenshots));
    },
    { box: true },
  ],

  // The seed goes to the report as an annotation, so a failed test can be run again with the same data.
  testDataSeed: [
    async ({ dataSeed }, use, testInfo) => {
      const seed = seedForTest(dataSeed, testInfo.titlePath.join(' > '));
      testInfo.annotations.push({ type: ANNOTATION.dataSeed, description: `run seed ${String(dataSeed)}, test seed ${String(seed)}` });
      await use(seed);
    },
    { box: true },
  ],

  // `auto`: the guard works in every test, also in a test that does not ask for it.
  writeGuard: [
    async ({ context, writeGuardRules, testLog }, use) => {
      const guard = new WriteGuard(context, writeGuardRules, testLog.logger('NET'));
      await guard.start();
      await use(guard);
      guard.failOnUnexpectedWrites();
    },
    { auto: true, box: true },
  ],

  // `auto`: the report of every test must be free of the folders of this computer, so no test has to ask for it.
  // It works before and after the test: Playwright also adds annotations while a test runs, for example for `test.skip()`.
  reportWithoutLocalPaths: [
    async ({}, use, testInfo) => {
      const testsFolder = testInfo.config.rootDir;
      makeAnnotationPathsRelative(testInfo.annotations, testsFolder);
      await use(undefined);
      makeAnnotationPathsRelative(testInfo.annotations, testsFolder);
    },
    { auto: true, box: true },
  ],
});
