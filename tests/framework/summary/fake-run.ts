import type { FullResult } from '@playwright/test/reporter';
import { STEP_SCREENSHOT_TYPE, stepScreenshotName } from '../../../src/framework/reporting/report-contract';
import type {
  SourceAttachment,
  SourceConfig,
  SourceResult,
  SourceStep,
  SourceSuite,
  SourceTest,
} from '../../../src/framework/reporting/summary/run-source';

/**
 * Small copies of the objects that Playwright gives to a reporter.
 * A self-test says only what matters for its check. Every other field gets a plain default.
 */

/** The root folder of the tests in a fake run. */
export const ROOT_DIR = '/repo/tests';

/** What a self-test can say about a fake test. */
export interface FakeTest {
  readonly project?: string;
  /** The spec file, from the root folder of the tests. */
  readonly file?: string;
  readonly line?: number;
  /** The titles of the `describe` blocks and then the title of the test. */
  readonly titles?: readonly string[];
  readonly tags?: readonly string[];
  readonly annotations?: SourceTest['annotations'];
  /** `failed` for a test that is marked with `test.fail()`. */
  readonly expectedStatus?: SourceResult['status'];
  /** One item per attempt. Without it the test has one passed attempt. */
  readonly results?: readonly SourceResult[];
}

/** A test of the project `chromium` with one passed attempt, unless the self-test says something else. */
export function fakeTest(spec: FakeTest = {}): SourceTest {
  const file = spec.file ?? 'site/sample.spec.ts';
  const results = spec.results ?? [fakeResult()];
  return {
    titlePath: () => ['', spec.project ?? 'chromium', file, ...(spec.titles ?? ['Sample test'])],
    outcome: () => outcomeOf(results, spec.expectedStatus ?? 'passed'),
    tags: [...(spec.tags ?? [])],
    annotations: [...(spec.annotations ?? [])],
    location: { file: `${ROOT_DIR}/${file}`, line: spec.line ?? 1, column: 1 },
    results,
  };
}

/** One attempt of a test. It passed in 100 ms unless the self-test says something else. */
export function fakeResult(spec: Partial<SourceResult> = {}): SourceResult {
  return { status: 'passed', duration: 100, retry: 0, errors: [], attachments: [], steps: [], ...spec };
}

/** A `test.step` step unless the self-test gives another category. */
export function fakeStep(title: string, spec: Partial<SourceStep> = {}): SourceStep {
  return { title, category: 'test.step', duration: 10, annotations: [], attachments: [], steps: [], ...spec };
}

/**
 * The picture that `TestReport` attaches at the end of a step. Playwright keeps it in memory.
 * `stepNumber` and `stepTitle` are those of the step: the name of the attachment is made from them.
 */
export function fakeScreenshot(stepNumber: number, stepTitle: string, content: string): SourceAttachment {
  return { name: stepScreenshotName(stepNumber, stepTitle), contentType: STEP_SCREENSHOT_TYPE, body: Buffer.from(content) };
}

/** The tree of tests of a run. The collector asks it only for the flat list of tests. */
export function fakeSuite(tests: readonly SourceTest[]): SourceSuite {
  return { allTests: () => tests };
}

/** The config of a run with two workers. */
export function fakeConfig(): SourceConfig {
  return { version: '1.65.1', workers: 2, rootDir: ROOT_DIR };
}

/** The result of a whole run. It has a fixed start time, so the expected texts are constants. */
export function fakeRunResult(spec: Partial<FullResult> = {}): FullResult {
  return { status: 'passed', startTime: new Date('2026-11-28T14:13:38.123Z'), duration: 1_500, ...spec };
}

/**
 * The rule of Playwright 1.65.1 for the outcome of a test (`computeTestCaseOutcome` in its source):
 * attempts that were skipped or interrupted do not count, and a mix of good and bad attempts is `flaky`.
 */
function outcomeOf(results: readonly SourceResult[], expectedStatus: SourceResult['status']): ReturnType<SourceTest['outcome']> {
  const finished = results.filter((result) => result.status !== 'skipped' && result.status !== 'interrupted');
  const unexpected = finished.filter((result) => result.status !== expectedStatus).length;
  if (finished.length === 0) {
    return 'skipped';
  }
  if (unexpected === 0) {
    return 'expected';
  }
  return unexpected === finished.length ? 'unexpected' : 'flaky';
}
