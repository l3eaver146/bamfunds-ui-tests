import type { FullConfig, TestCase, TestError, TestResult, TestStep } from '@playwright/test/reporter';

/**
 * The parts of Playwright's reporter objects that the summary reads.
 *
 * The real objects (`FullConfig`, `Suite`, `TestCase`, `TestResult`, `TestStep`) fit these types as they are,
 * and the compiler checks it in `SummaryReporter`. A self-test builds small objects of the same shape.
 */

/** `rootDir` is the folder that Playwright gives to reporters as the start of every relative path. */
export type SourceConfig = Pick<FullConfig, 'version' | 'workers' | 'rootDir'>;

/** An error of a test, of a step or of the run. `value` is set when the code threw something that is not an `Error`. */
export type SourceError = Pick<TestError, 'message' | 'value' | 'stack' | 'location'>;

/** A file of a test. Playwright gives its content in `body`, or the place of the file in `path`. */
export type SourceAttachment = TestResult['attachments'][number];

/**
 * One step of an attempt. Playwright makes a step for many things, and `category` says for which:
 * `test.step` for a step of the test, `hook`, `fixture`, `expect`, `pw:api` and `test.attach` for the others.
 */
export interface SourceStep extends Pick<TestStep, 'title' | 'category' | 'duration' | 'annotations'> {
  readonly error?: SourceError;
  readonly attachments: readonly SourceAttachment[];
  readonly steps: readonly SourceStep[];
}

/** One attempt of a test. */
export interface SourceResult extends Pick<TestResult, 'status' | 'duration' | 'retry'> {
  readonly errors: readonly SourceError[];
  readonly attachments: readonly SourceAttachment[];
  readonly steps: readonly SourceStep[];
}

/** One test of one project. The same test in two projects is two objects. */
export interface SourceTest extends Pick<TestCase, 'tags' | 'annotations' | 'location'> {
  /** `['', project name, file name, ...titles of the describe blocks, title of the test]`. */
  titlePath(): readonly string[];
  /** The verdict of Playwright over all attempts: `expected`, `unexpected`, `flaky` or `skipped`. */
  outcome(): ReturnType<TestCase['outcome']>;
  /** One item per attempt. Empty when the test did not run. */
  readonly results: readonly SourceResult[];
}

/** The root suite of a run. */
export interface SourceSuite {
  /** Every test of every project, as a flat list. */
  allTests(): readonly SourceTest[];
}
