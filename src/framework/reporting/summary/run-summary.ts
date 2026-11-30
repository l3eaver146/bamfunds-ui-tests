/**
 * The data of the summary report.
 *
 * `SummaryCollector` fills these types. `summary.json` is a `RunSummary` written as it is, and the Markdown
 * pages are made from nothing else, so the JSON and the pages can never disagree.
 * The types hold only text, numbers and lists. Every path starts at the report folder and uses `/`.
 */

/** How the run ended, in the words of Playwright. Another script reads this field from `summary.json`. */
export type RunStatus = 'passed' | 'failed' | 'timedout' | 'interrupted';

/**
 * How one test ended.
 * `flaky`: it failed and then passed after a retry. `timedOut` and `interrupted` are two kinds of a failed test.
 */
export type TestStatus = 'passed' | 'failed' | 'flaky' | 'skipped' | 'timedOut' | 'interrupted';

/**
 * How one step ended.
 * `unfinished`: the step was still running when the test was stopped, for example by the time limit of the test.
 */
export type StepStatus = 'passed' | 'failed' | 'skipped' | 'unfinished';

/** One step of a test: a `test.step` call of the test body, of a hook or of a fixture. */
export interface StepSummary {
  /** The place of the step in the test, from 1. */
  readonly number: number;
  readonly title: string;
  readonly status: StepStatus;
  /** 0 for a step that did not finish: nobody measured its time. */
  readonly durationMs: number;
  /** Why the step failed, as plain text. */
  readonly error?: string;
  /** The path of the picture of the page at the end of the step. */
  readonly screenshot?: string;
}

/** An annotation that has no field of its own in `TestSummary`, for example `data-seed`, `skip` or `fail`. */
export interface AnnotationSummary {
  readonly type: string;
  readonly description?: string;
}

/** One test of one project. */
export interface TestSummary {
  /** A name that no other test of the run has. It is safe as a file name: the page of the test is `tests/<key>.md`. */
  readonly key: string;
  /** The id of the scenario, for example `CF-03`. A test without the `id` annotation has none. */
  readonly id?: string;
  /** The titles of the `describe` blocks around the test, from the outer one to the inner one. */
  readonly groups: readonly string[];
  /** The title of the test itself. The title of a scenario starts with its id. */
  readonly title: string;
  readonly project: string;
  /** The path of the spec file, from the root folder of the tests. */
  readonly file: string;
  readonly line: number;
  /** From the tags: `smoke` or `regression`. */
  readonly suite?: string;
  /** From the tags: `critical`, `high`, `medium` or `low`. */
  readonly severity?: string;
  /** From the tags: every tag that is not a suite and not a severity. */
  readonly areas: readonly string[];
  readonly owner?: string;
  readonly requirement?: string;
  readonly annotations: readonly AnnotationSummary[];
  readonly status: TestStatus;
  /** The time of all attempts together, so a test with retries shows its real cost. */
  readonly durationMs: number;
  /** How many times the test was run again after a failure. */
  readonly retries: number;
  /** The errors as plain text, without the colour codes of the terminal. */
  readonly errors: readonly string[];
  /** The steps of the last attempt. */
  readonly steps: readonly StepSummary[];
  /** The path of the text log of the last attempt. */
  readonly log?: string;
  /** How many lines of the log have the level WARN. */
  readonly logWarnings: number;
  /** How many lines of the log have the level ERROR. */
  readonly logErrors: number;
}

/** Where and with what the run was made. */
export interface RunFacts {
  readonly playwright: string;
  readonly node: string;
  readonly os: string;
  readonly workers: number;
  /** The projects that have tests in this run. */
  readonly projects: readonly string[];
}

/** The number of tests by result. The four groups together give `total`. */
export interface RunTotals {
  readonly total: number;
  readonly passed: number;
  /** Also the tests that ran out of time or were interrupted. */
  readonly failed: number;
  readonly flaky: number;
  readonly skipped: number;
}

/** One run of the tests. */
export interface RunSummary {
  readonly status: RunStatus;
  /** The start of the run as an ISO 8601 text in UTC, for example `2026-11-28T14:13:38.123Z`. */
  readonly startedAt: string;
  readonly durationMs: number;
  readonly facts: RunFacts;
  readonly totals: RunTotals;
  /** Errors that belong to no test, for example a crash of a worker. They explain a failed run with no failed test. */
  readonly errors: readonly string[];
  /** In a stable order: by project, then by id, then by title. */
  readonly tests: readonly TestSummary[];
}
