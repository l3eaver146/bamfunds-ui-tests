import { relative, sep } from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import type { FullResult } from '@playwright/test/reporter';
import { parseLogLine } from '../log-line';
import { ANNOTATION, SEVERITY_TAGS, STEP_SCREENSHOT_TYPE, SUITE_TAGS, TEST_LOG_ATTACHMENT, stepScreenshotName } from '../report-contract';
import type { CollectedRun, EvidenceFile, EvidenceSource } from './collected-run';
import type { SourceAttachment, SourceConfig, SourceError, SourceResult, SourceStep, SourceSuite, SourceTest } from './run-source';
import type { RunTotals, StepStatus, StepSummary, TestStatus, TestSummary } from './run-summary';
import { stepScreenshotPath, testLogPath } from './summary-layout';
import { TestKeys } from './test-keys';

/** The facts about the machine that builds the report. They come from outside, so the collector reads no global state. */
export interface HostFacts {
  readonly node: string;
  readonly os: string;
}

/** Reads a whole file. The collector needs it only for a log that Playwright gives as a path. */
export type FileReader = (path: string) => Buffer;

/** The category that Playwright gives to a `test.step` call. Its type is `string`, so the compiler finds no typo in it. */
const TEST_STEP = 'test.step';

/** The annotations that have their own fields in `TestSummary`. */
const NAMED_ANNOTATIONS: ReadonlySet<string> = new Set([ANNOTATION.id, ANNOTATION.owner, ANNOTATION.requirement]);

/** A test with the facts that give it its place in the report. */
interface ListedTest {
  readonly source: SourceTest;
  readonly project: string;
  readonly id: string | undefined;
  readonly groups: readonly string[];
  readonly title: string;
  /** The titles of the `describe` blocks and of the test as one text, for the order of the tests and for the key of a test. */
  readonly fullTitle: string;
  readonly file: string;
  readonly line: number;
}

/** One part of the report together with the files that it links to. */
interface WithFiles<Summary> {
  readonly summary: Summary;
  readonly files: readonly EvidenceFile[];
}

/** The text log of a test: the file for the report and the number of its lines by level. */
interface LogSummary {
  readonly file: EvidenceFile;
  readonly warnings: number;
  readonly errors: number;
}

/**
 * Turns the objects that Playwright gives to a reporter into the data of the summary report.
 *
 * It works once, at the end of the run, on the whole tree of tests. Playwright has put every attempt of every
 * test there, whatever worker or shard ran it, so parallel runs, merged shards and retries need no extra code.
 * It keeps no state between calls and writes nothing: `SummaryWriter` does the writing.
 */
export class SummaryCollector {
  constructor(
    private readonly host: HostFacts,
    private readonly readFile: FileReader,
  ) {}

  /**
   * `runErrors` are the errors that Playwright reported outside of any test.
   * The tests are sorted. The tree keeps them in the order of the files, and after `merge-reports` in the order
   * of the shards, and a sorted list gives the same report every time.
   */
  collect(config: SourceConfig, suite: SourceSuite, result: FullResult, runErrors: readonly SourceError[]): CollectedRun {
    const listed = suite
      .allTests()
      .map((test) => listTest(test, config.rootDir))
      .sort(compareListed);
    const keys = new TestKeys();
    const collected = listed.map((test) => this.summarize(test, keys.next(test.project, test.id ?? test.fullTitle), config.rootDir));
    const tests = collected.map((test) => test.summary);

    return {
      run: {
        status: result.status,
        startedAt: result.startTime.toISOString(),
        durationMs: Math.round(result.duration),
        facts: {
          playwright: config.version,
          node: this.host.node,
          os: this.host.os,
          workers: config.workers,
          projects: [...new Set(tests.map((test) => test.project))],
        },
        totals: totalsOf(tests),
        errors: runErrors.map((error) => errorText(error, config.rootDir)),
        tests,
      },
      files: collected.flatMap((test) => test.files),
    };
  }

  /** The steps, the log and the screenshots are those of the last attempt: it is the one that gave the test its result. */
  private summarize(test: ListedTest, key: string, rootDir: string): WithFiles<TestSummary> {
    const { source } = test;
    const lastAttempt = source.results.at(-1);
    const status = statusOf(source);
    const tags = [...new Set(source.tags)];
    const steps = ownSteps(lastAttempt?.steps ?? []).map((step, index) => summarizeStep(step, index + 1, key, rootDir));
    const log = this.summarizeLog(lastAttempt, key);

    return {
      summary: {
        key,
        id: test.id,
        groups: test.groups,
        title: test.title,
        project: test.project,
        file: test.file,
        line: test.line,
        suite: tagName(tags.find((tag) => SUITE_TAGS.includes(tag))),
        severity: tagName(tags.find((tag) => SEVERITY_TAGS.includes(tag))),
        areas: tags.filter((tag) => !SUITE_TAGS.includes(tag) && !SEVERITY_TAGS.includes(tag)).map((tag) => tagName(tag)),
        owner: lastDescription(source.annotations, ANNOTATION.owner),
        requirement: lastDescription(source.annotations, ANNOTATION.requirement),
        annotations: source.annotations
          .filter((annotation) => !NAMED_ANNOTATIONS.has(annotation.type))
          .map(({ type, description }) => ({ type, description })),
        status,
        durationMs: Math.round(source.results.reduce((total, attempt) => total + attempt.duration, 0)),
        retries: lastAttempt?.retry ?? 0,
        errors: errorsOf(source, status, rootDir),
        steps: steps.map((step) => step.summary),
        log: log?.file.path,
        logWarnings: log?.warnings ?? 0,
        logErrors: log?.errors ?? 0,
      },
      files: [...steps.flatMap((step) => step.files), ...(log === undefined ? [] : [log.file])],
    };
  }

  /** Finds the text log of an attempt and counts its WARN and ERROR lines. */
  private summarizeLog(attempt: SourceResult | undefined, key: string): LogSummary | undefined {
    const attachment = attempt?.attachments.find((candidate) => candidate.name === TEST_LOG_ATTACHMENT);
    const source = attachment === undefined ? undefined : sourceOf(attachment);
    if (source === undefined) {
      return undefined;
    }
    const text = ('body' in source ? source.body : this.readFile(source.file)).toString('utf8');
    let warnings = 0;
    let errors = 0;
    for (const line of text.split('\n')) {
      const level = parseLogLine(line)?.level;
      warnings += level === 'WARN' ? 1 : 0;
      errors += level === 'ERROR' ? 1 : 0;
    }
    return { file: { path: testLogPath(key), source }, warnings, errors };
  }
}

/**
 * Reads the place of a test in the report from its title path.
 * The third item of the path, the name of the file, is not used: the report takes the file from `location`, which has the full path.
 */
function listTest(test: SourceTest, rootDir: string): ListedTest {
  const [, project = '', , ...titles] = test.titlePath();
  return {
    source: test,
    project,
    id: lastDescription(test.annotations, ANNOTATION.id),
    groups: titles.slice(0, -1),
    title: titles.at(-1) ?? '',
    fullTitle: titles.join(' '),
    file: relativeFile(rootDir, test.location.file),
    line: test.location.line,
  };
}

/** By project, then by id, then by title. The file and the line settle the order of tests with the same title. */
function compareListed(first: ListedTest, second: ListedTest): number {
  return (
    compareText(first.project, second.project) ||
    compareIds(first.id, second.id) ||
    compareText(first.fullTitle, second.fullTitle) ||
    compareText(first.file, second.file) ||
    first.line - second.line
  );
}

/** Tests without an id come after the tests with one. */
function compareIds(first: string | undefined, second: string | undefined): number {
  if (first === undefined || second === undefined) {
    return Number(first === undefined) - Number(second === undefined);
  }
  return compareText(first, second);
}

/**
 * Compares two texts without the case of letters first, so `alpha` comes before `Beta`.
 * It compares the codes of the characters: `localeCompare` can give another order on a machine with another language.
 */
function compareText(first: string, second: string): number {
  return compareCodes(first.toLowerCase(), second.toLowerCase()) || compareCodes(first, second);
}

function compareCodes(first: string, second: string): number {
  if (first === second) {
    return 0;
  }
  return first < second ? -1 : 1;
}

/**
 * One status per test. It is the verdict of Playwright over all attempts (`outcome()`), with a more exact word
 * for a bad end: `timedOut` or `interrupted`. A test that never ran is `skipped`: the report has no other word for it.
 * `interrupted` is checked first: for a test that was stopped in the middle (Ctrl+C) `outcome()` says `skipped`,
 * and the report says what really happened.
 */
function statusOf(test: SourceTest): TestStatus {
  const lastStatus = test.results.at(-1)?.status;
  if (lastStatus === 'interrupted') {
    return 'interrupted';
  }
  switch (test.outcome()) {
    case 'skipped':
      return 'skipped';
    case 'flaky':
      return 'flaky';
    case 'expected':
      return 'passed';
    case 'unexpected':
      return lastStatus === 'timedOut' ? 'timedOut' : 'failed';
  }
}

/**
 * The errors of the last attempt that has any.
 * For a flaky test it is the failed attempt: the last one passed and has nothing to say about the problem.
 * A passed test has no errors in the report, also a test that is marked with `test.fail()`:
 * it fails on purpose, and its error is the expected result, not a problem.
 */
function errorsOf(test: SourceTest, status: TestStatus, rootDir: string): string[] {
  if (status === 'passed' || status === 'skipped') {
    return [];
  }
  const failedAttempt = [...test.results].reverse().find((attempt) => attempt.errors.length > 0);
  return (failedAttempt?.errors ?? []).map((error) => errorText(error, rootDir));
}

/** An error as plain text. The messages of Playwright come with the colour codes of the terminal. */
function errorText(error: SourceError, rootDir: string): string {
  const text = stripVTControlCharacters(error.message ?? error.value ?? error.stack ?? 'Unknown error').trim();
  if (error.location === undefined) {
    return text;
  }
  const { file, line, column } = error.location;
  return `${text}\n    at ${relativeFile(rootDir, file)}:${String(line)}:${String(column)}`;
}

/**
 * The steps of the test in the order they ran: every `test.step` that is not inside another `test.step`.
 *
 * Playwright puts a step that a hook or a fixture started inside the step of that hook, and a step that ran
 * inside `expect(…).toPass()` inside the step of that check. So the search goes into every step of another kind.
 * It does not go into a `test.step`: what is inside a step is a detail of that step.
 */
function ownSteps(steps: readonly SourceStep[]): SourceStep[] {
  return steps.flatMap((step) => (step.category === TEST_STEP ? [step] : ownSteps(step.steps)));
}

/** A step that did not finish has the duration -1 (see `stepStatusOf`). The report shows 0 for it. */
function summarizeStep(step: SourceStep, number: number, key: string, rootDir: string): WithFiles<StepSummary> {
  const picture = step.attachments.find((attachment) => isStepScreenshot(attachment, step.title));
  const source = picture === undefined ? undefined : sourceOf(picture);
  const file = source === undefined ? undefined : { path: stepScreenshotPath(key, number), source };
  return {
    summary: {
      number,
      title: step.title,
      status: stepStatusOf(step),
      durationMs: Math.max(0, Math.round(step.duration)),
      error: step.error === undefined ? undefined : errorText(step.error, rootDir),
      screenshot: file?.path,
    },
    files: file === undefined ? [] : [file],
  };
}

/**
 * Says if an attachment of a step is the picture that `TestReport` took at the end of that step.
 * The content type alone is not enough: the code of a step can attach its own JPEG, and that one comes first.
 * So the name is checked too. It starts with the number that `TestReport` gave to the step, for example `03 Submit the form.jpg`.
 */
function isStepScreenshot(attachment: SourceAttachment, stepTitle: string): boolean {
  const numberInName = Number.parseInt(attachment.name, 10);
  return attachment.contentType === STEP_SCREENSHOT_TYPE && attachment.name === stepScreenshotName(numberInName, stepTitle);
}

/**
 * Playwright sets the duration when a step ends. It stays -1 for a step that was still running when the test
 * was stopped: by its time limit, by the time limit of the run or by Ctrl+C. Such a step did not pass.
 * `test.step.skip()` and `step.skip()` leave the annotation `skip` on the step.
 */
function stepStatusOf(step: SourceStep): StepStatus {
  if (step.error !== undefined) {
    return 'failed';
  }
  if (step.duration < 0) {
    return 'unfinished';
  }
  return step.annotations.some((annotation) => annotation.type === 'skip') ? 'skipped' : 'passed';
}

/** Playwright gives the content of an attachment in memory, or a path when the test attached a file. Both are fine. */
function sourceOf(attachment: SourceAttachment): EvidenceSource | undefined {
  if (attachment.body !== undefined) {
    return { body: attachment.body };
  }
  return attachment.path === undefined ? undefined : { file: attachment.path };
}

function totalsOf(tests: readonly TestSummary[]): RunTotals {
  const count = (...statuses: TestStatus[]): number => tests.filter((test) => statuses.includes(test.status)).length;
  return {
    total: tests.length,
    passed: count('passed'),
    failed: count('failed', 'timedOut', 'interrupted'),
    flaky: count('flaky'),
    skipped: count('skipped'),
  };
}

/** A `describe` block and a test can both have the annotation. The last one is the closest to the test. */
function lastDescription(annotations: SourceTest['annotations'], type: string): string | undefined {
  return annotations.filter((annotation) => annotation.type === type).at(-1)?.description;
}

/** `@smoke` -> `smoke`. */
function tagName(tag: string): string;
function tagName(tag: string | undefined): string | undefined;
function tagName(tag: string | undefined): string | undefined {
  return tag?.replace(/^@/, '');
}

/** The path of a file from the root folder of the tests, with `/` on every system. */
function relativeFile(rootDir: string, file: string): string {
  return relative(rootDir, file).split(sep).join('/');
}
