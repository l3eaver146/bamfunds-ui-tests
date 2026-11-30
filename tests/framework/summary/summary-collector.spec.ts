import { expect, test } from '@playwright/test';
import { formatLogLine } from '../../../src/framework/reporting/log-line';
import type { LogLevel } from '../../../src/framework/reporting/logger';
import type { CollectedRun } from '../../../src/framework/reporting/summary/collected-run';
import type { SourceError, SourceResult, SourceTest } from '../../../src/framework/reporting/summary/run-source';
import type { TestStatus, TestSummary } from '../../../src/framework/reporting/summary/run-summary';
import { SummaryCollector } from '../../../src/framework/reporting/summary/summary-collector';
import { ROOT_DIR, fakeConfig, fakeResult, fakeRunResult, fakeScreenshot, fakeStep, fakeSuite, fakeTest } from './fake-run';

const HOST = { node: 'v22.13.0', os: 'linux 6.8.0 (x64)' };

/** The `id` annotation that `scenario()` gives to a test. */
const ID_CF_01 = { type: 'id', description: 'CF-01' };

/** What one check of the status needs: the attempts of a test and the status that the report must show. */
interface StatusCase {
  readonly results: readonly SourceResult[];
  /** `failed` for a test that is marked with `test.fail()`. */
  readonly expectedStatus?: SourceResult['status'];
  readonly status: TestStatus;
}

const FAILED = fakeResult({ status: 'failed' });
const FAILED_RETRY = fakeResult({ status: 'failed', retry: 1 });
const PASSED = fakeResult();
const PASSED_RETRY = fakeResult({ retry: 1 });

const STATUS_CASES: ReadonlyMap<string, StatusCase> = new Map<string, StatusCase>([
  ['a test that passed', { results: [PASSED], status: 'passed' }],
  ['a test that failed', { results: [FAILED], status: 'failed' }],
  ['a test that ran out of time', { results: [fakeResult({ status: 'timedOut' })], status: 'timedOut' }],
  ['a test that failed and passed on the retry', { results: [FAILED, PASSED_RETRY], status: 'flaky' }],
  ['a test that failed on every attempt', { results: [FAILED, FAILED_RETRY], status: 'failed' }],
  ['a test that passed and then ran out of time', { results: [PASSED, fakeResult({ status: 'timedOut', retry: 1 })], status: 'flaky' }],
  ['a skipped test', { results: [fakeResult({ status: 'skipped' })], status: 'skipped' }],
  ['a test that never ran', { results: [], status: 'skipped' }],
  ['a test that was stopped in the middle', { results: [fakeResult({ status: 'interrupted' })], status: 'interrupted' }],
  ['a test with test.fail() that failed', { results: [FAILED], expectedStatus: 'failed', status: 'passed' }],
  ['a test with test.fail() that passed', { results: [PASSED], expectedStatus: 'failed', status: 'failed' }],
]);

/** A reader for the runs that keep everything in memory. A call of it is a bug of the collector. */
function noFiles(path: string): Buffer {
  throw new Error(`The collector must not read "${path}".`);
}

function collect(tests: readonly SourceTest[], runErrors: readonly SourceError[] = []): CollectedRun {
  return new SummaryCollector(HOST, noFiles).collect(fakeConfig(), fakeSuite(tests), fakeRunResult(), runErrors);
}

/** The summary of one test that is alone in its run. */
function summarize(test: SourceTest): TestSummary {
  const [summary] = collect([test]).run.tests;
  if (summary === undefined) {
    throw new Error('The collector gave no test.');
  }
  return summary;
}

/** A test with one attempt. */
function testWith(result: Partial<SourceResult>): SourceTest {
  return fakeTest({ annotations: [ID_CF_01], results: [fakeResult(result)] });
}

/**
 * A text log as `TestLog` writes it: one line per level, in the given order.
 * The message has the words WARN and ERROR on purpose: only the level column counts.
 */
function logOf(...levels: LogLevel[]): Buffer {
  const time = new Date('2026-11-28T14:13:38.123Z');
  const lines = levels.map((level) => formatLogLine({ time, level, source: 'UI', message: 'Text with WARN | ERROR | inside' }));
  return Buffer.from(`${lines.join('\n')}\n`);
}

test.describe('SummaryCollector: the run', () => {
  test('takes the status, the start and the time of the run from Playwright', () => {
    const result = fakeRunResult({ status: 'timedout', duration: 1_499.6 });

    const { run } = new SummaryCollector(HOST, noFiles).collect(fakeConfig(), fakeSuite([fakeTest()]), result, []);

    expect(run).toMatchObject({ status: 'timedout', startedAt: '2026-11-28T14:13:38.123Z', durationMs: 1_500 });
  });

  test('reports the versions, the machine, the workers and the projects that have tests', () => {
    const tests = [fakeTest({ project: 'firefox' }), fakeTest({ project: 'chromium' }), fakeTest({ project: 'firefox', line: 2 })];

    const { run } = collect(tests);

    expect(run.facts).toEqual({
      playwright: '1.65.1',
      node: 'v22.13.0',
      os: 'linux 6.8.0 (x64)',
      workers: 2,
      projects: ['chromium', 'firefox'],
    });
  });

  /** A test that ran out of time or was stopped is a failed test for the totals. */
  test('counts every test once in the totals', () => {
    const statuses = ['passed', 'passed', 'failed', 'timedOut', 'interrupted', 'skipped'] as const;
    const tests = statuses.map((status, index) => fakeTest({ line: index + 1, results: [fakeResult({ status })] }));
    const flaky = fakeTest({ line: 99, results: [fakeResult({ status: 'failed' }), fakeResult({ retry: 1 })] });

    const { run } = collect([...tests, flaky]);

    expect(run.totals).toEqual({ total: 7, passed: 2, failed: 3, flaky: 1, skipped: 1 });
  });

  test('keeps the errors outside of tests, without the colour codes of the terminal', () => {
    const { run } = collect([fakeTest()], [{ message: '\u001b[31mError: a worker crashed\u001b[39m' }]);

    expect(run.errors).toEqual(['Error: a worker crashed']);
  });

  test('gives an empty summary for a run without tests', () => {
    const { run, files } = collect([]);

    expect(run.tests).toEqual([]);
    expect(run.totals).toEqual({ total: 0, passed: 0, failed: 0, flaky: 0, skipped: 0 });
    expect(files).toEqual([]);
  });
});

test.describe('SummaryCollector: the status of a test', () => {
  for (const [name, { results, expectedStatus, status }] of STATUS_CASES) {
    test(`${name} gets the status "${status}"`, () => {
      const summary = summarize(fakeTest({ results, expectedStatus }));

      expect(summary.status).toBe(status);
    });
  }

  test('adds the time of all attempts and gives the number of the last retry', () => {
    const first = fakeResult({ status: 'failed', duration: 300.4 });
    const second = fakeResult({ status: 'failed', duration: 200.4, retry: 1 });

    const summary = summarize(fakeTest({ results: [first, second] }));

    expect(summary).toMatchObject({ durationMs: 501, retries: 1 });
  });
});

test.describe('SummaryCollector: the facts of a test', () => {
  test('splits the title into the describe blocks and the title of the test', () => {
    const titles = ['Contact form', 'CF-01 Send a message'];
    const inBlock = fakeTest({ project: 'firefox', file: 'site/contact.spec.ts', line: 12, titles });

    const summary = summarize(inBlock);

    expect(summary).toMatchObject({
      project: 'firefox',
      groups: ['Contact form'],
      title: 'CF-01 Send a message',
      file: 'site/contact.spec.ts',
      line: 12,
    });
  });

  /** A describe block and its test can have the same tag. Playwright then gives that tag twice. */
  test('reads the suite, the severity and the areas from the tags, and takes a tag that comes twice only once', () => {
    const summary = summarize(fakeTest({ tags: ['@smoke', '@critical', '@contact-form', '@validation', '@contact-form'] }));

    expect(summary).toMatchObject({ suite: 'smoke', severity: 'critical', areas: ['contact-form', 'validation'] });
  });

  test('reads the id, the owner and the requirement from the annotations and keeps the other ones', () => {
    const summary = summarize(
      fakeTest({
        annotations: [
          ID_CF_01,
          { type: 'owner', description: 'QA team' },
          { type: 'requirement', description: 'Task, point 3' },
          { type: 'data-seed', description: '20261128' },
          { type: 'slow' },
        ],
      }),
    );

    expect(summary).toMatchObject({ id: 'CF-01', owner: 'QA team', requirement: 'Task, point 3' });
    expect(summary.annotations).toEqual([{ type: 'data-seed', description: '20261128' }, { type: 'slow' }]);
  });

  test('takes the annotation that is closest to the test when a describe block has the same one', () => {
    const summary = summarize(
      fakeTest({
        annotations: [
          { type: 'owner', description: 'Owner of the block' },
          { type: 'owner', description: 'Owner of the test' },
        ],
      }),
    );

    expect(summary.owner).toBe('Owner of the test');
  });

  /** `toEqual` reads a field with the value `undefined` as a missing field, so `{}` means: none of the five is set. */
  test('a test without tags and annotations has no id, no suite and no areas', () => {
    const summary = summarize(fakeTest());

    const { id, suite, severity, owner, requirement } = summary;
    expect(summary).toMatchObject({ areas: [], annotations: [] });
    expect({ id, suite, severity, owner, requirement }).toEqual({});
  });
});

test.describe('SummaryCollector: the errors of a test', () => {
  test('removes the colour codes of the terminal from an error', () => {
    const summary = summarize(
      testWith({ status: 'failed', errors: [{ message: '\u001b[31mError: \u001b[39m\u001b[2mexpected\u001b[22m \u001b[32m1\u001b[39m' }] }),
    );

    expect(summary.errors).toEqual(['Error: expected 1']);
  });

  test('adds the place of an error, from the root folder of the tests', () => {
    const location = { file: `${ROOT_DIR}/site/contact.spec.ts`, line: 20, column: 5 };

    const summary = summarize(testWith({ status: 'failed', errors: [{ message: 'Error: no button', location }] }));

    expect(summary.errors).toEqual(['Error: no button\n    at site/contact.spec.ts:20:5']);
  });

  test('shows a thrown value that is not an Error', () => {
    const summary = summarize(testWith({ status: 'failed', errors: [{ value: 'just a text' }] }));

    expect(summary.errors).toEqual(['just a text']);
  });

  test('a flaky test shows the error of its failed attempt', () => {
    const failedAttempt = fakeResult({ status: 'failed', errors: [{ message: 'Error: the first attempt' }] });

    const summary = summarize(fakeTest({ results: [failedAttempt, fakeResult({ retry: 1 })] }));

    expect(summary.errors).toEqual(['Error: the first attempt']);
  });

  test('a test that failed twice shows only the errors of the last attempt', () => {
    const first = fakeResult({ status: 'failed', errors: [{ message: 'Error: the first attempt' }] });
    const second = fakeResult({
      status: 'failed',
      retry: 1,
      errors: [{ message: 'Error: the second attempt' }, { message: 'Error: in the afterEach hook' }],
    });

    const summary = summarize(fakeTest({ results: [first, second] }));

    expect(summary.errors).toEqual(['Error: the second attempt', 'Error: in the afterEach hook']);
  });

  test('a test with test.fail() that failed as planned shows no error', () => {
    const plannedFailure = fakeResult({ status: 'failed', errors: [{ message: 'Error: the known bug' }] });

    const summary = summarize(fakeTest({ expectedStatus: 'failed', results: [plannedFailure] }));

    expect(summary.errors).toEqual([]);
  });
});

test.describe('SummaryCollector: the steps of a test', () => {
  test('takes the steps of the last attempt, in the order they ran, with numbers from 1', () => {
    const first = fakeResult({ status: 'failed', steps: [fakeStep('A step of the first attempt')] });
    const second = fakeResult({
      retry: 1,
      steps: [fakeStep('Open the contact page', { duration: 120.4 }), fakeStep('Send the form', { duration: 80 })],
    });

    const summary = summarize(fakeTest({ results: [first, second] }));

    expect(summary.steps).toEqual([
      { number: 1, title: 'Open the contact page', status: 'passed', durationMs: 120 },
      { number: 2, title: 'Send the form', status: 'passed', durationMs: 80 },
    ]);
  });

  test('does not take the calls of Playwright, the checks and the attachments for steps', () => {
    const summary = summarize(
      testWith({
        steps: [
          fakeStep('page.goto(/contact)', { category: 'pw:api' }),
          fakeStep('Open the contact page'),
          fakeStep('expect.toBeVisible', { category: 'expect' }),
          fakeStep('attach "test-log.txt"', { category: 'test.attach' }),
        ],
      }),
    );

    expect(summary.steps.map((step) => step.title)).toEqual(['Open the contact page']);
  });

  /** `await expect(async () => { await steps.reload(); … }).toPass()`: Playwright puts the steps of the body inside the check. */
  test('finds the steps that ran inside a check that repeats its body', () => {
    const check = fakeStep('Expect "toPass"', { category: 'expect', steps: [fakeStep('Reload the page'), fakeStep('Read the status')] });

    const summary = summarize(testWith({ steps: [fakeStep('Send the form'), check] }));

    expect(summary.steps.map((step) => `${String(step.number)}. ${step.title}`)).toEqual([
      '1. Send the form',
      '2. Reload the page',
      '3. Read the status',
    ]);
  });

  test('finds the steps that a hook or a fixture started', () => {
    const beforeHooks = fakeStep('Before Hooks', {
      category: 'hook',
      steps: [
        fakeStep('beforeEach hook', { category: 'hook', steps: [fakeStep('Accept the cookies')] }),
        fakeStep('fixture: contactSteps', { category: 'fixture', steps: [fakeStep('Open the contact page')] }),
      ],
    });
    const afterHooks = fakeStep('After Hooks', { category: 'hook', steps: [fakeStep('Close the dialog')] });

    const summary = summarize(testWith({ steps: [beforeHooks, fakeStep('Send the form'), afterHooks] }));

    expect(summary.steps.map((step) => `${String(step.number)}. ${step.title}`)).toEqual([
      '1. Accept the cookies',
      '2. Open the contact page',
      '3. Send the form',
      '4. Close the dialog',
    ]);
  });

  test('does not list a step that is inside another step', () => {
    const summary = summarize(testWith({ steps: [fakeStep('Fill the form', { steps: [fakeStep('Fill the name')] })] }));

    expect(summary.steps.map((step) => step.title)).toEqual(['Fill the form']);
  });

  test('a step with an error is failed and shows the error as plain text', () => {
    const broken = fakeStep('Send the form', { error: { message: '\u001b[31mError: no button\u001b[39m' } });

    const summary = summarize(testWith({ status: 'failed', steps: [broken] }));

    expect(summary.steps).toEqual([{ number: 1, title: 'Send the form', status: 'failed', durationMs: 10, error: 'Error: no button' }]);
  });

  test('a step that was skipped with test.step.skip() is skipped', () => {
    const summary = summarize(testWith({ steps: [fakeStep('Read the answer', { annotations: [{ type: 'skip' }] })] }));

    expect(summary.steps.map((step) => step.status)).toEqual(['skipped']);
  });

  /** Playwright gives the duration -1 to a step that never ended, for example after the time limit of the test. */
  test('a step that was still running when the test was stopped is unfinished, and a step of 0 ms is passed', () => {
    const steps = [fakeStep('Open the contact page', { duration: 0 }), fakeStep('Wait for the answer', { duration: -1 })];

    const summary = summarize(testWith({ status: 'timedOut', steps }));

    expect(summary.steps).toEqual([
      { number: 1, title: 'Open the contact page', status: 'passed', durationMs: 0 },
      { number: 2, title: 'Wait for the answer', status: 'unfinished', durationMs: 0 },
    ]);
  });
});

test.describe('SummaryCollector: screenshots and the log', () => {
  test('gives a step screenshot from memory a file that is named by the number of the step', () => {
    const picture = fakeScreenshot(2, 'Send the form', 'the page after step 2');

    const steps = [fakeStep('Open the contact page'), fakeStep('Send the form', { attachments: [picture] })];

    const { run, files } = collect([testWith({ steps })]);

    expect(run.tests[0]?.steps.map((step) => step.screenshot)).toEqual([undefined, 'tests/chromium-CF-01/02.jpg']);
    expect(files).toEqual([{ path: 'tests/chromium-CF-01/02.jpg', source: { body: picture.body } }]);
  });

  test('takes a step screenshot that Playwright gives as a path to a file', () => {
    const picture = { name: '01 Open the contact page.jpg', contentType: 'image/jpeg', path: '/blob/resources/0a1b2c.jpg' };

    const { run, files } = collect([testWith({ steps: [fakeStep('Open the contact page', { attachments: [picture] })] })]);

    expect(run.tests[0]?.steps.map((step) => step.screenshot)).toEqual(['tests/chromium-CF-01/01.jpg']);
    expect(files).toEqual([{ path: 'tests/chromium-CF-01/01.jpg', source: { file: '/blob/resources/0a1b2c.jpg' } }]);
  });

  /**
   * `chart` has the content type of a step screenshot, but its name is not the one that `TestReport` gives.
   * `wrongType` has the name of a step screenshot, but its content is not a JPEG: the report would save it as a broken `.jpg` file.
   */
  test('does not take another attachment of a step for its screenshot', () => {
    const notes = { name: 'notes.txt', contentType: 'text/plain', body: Buffer.from('some notes') };
    const png = { name: 'diff.png', contentType: 'image/png', body: Buffer.from('a png picture') };
    const chart = { name: 'chart.jpg', contentType: 'image/jpeg', body: Buffer.from('a chart that the step drew') };
    const wrongType = { ...fakeScreenshot(1, 'Compare the pages', 'a png picture'), contentType: 'image/png' };
    const attachments = [notes, png, chart, wrongType];

    const { run, files } = collect([testWith({ steps: [fakeStep('Compare the pages', { attachments })] })]);

    expect(run.tests[0]?.steps.map((step) => step.screenshot)).toEqual([undefined]);
    expect(files).toEqual([]);
  });

  test('takes the picture of the page when the step attached its own JPEG before it', () => {
    const chart = { name: 'chart.jpg', contentType: 'image/jpeg', body: Buffer.from('a chart that the step drew') };
    const picture = fakeScreenshot(1, 'Draw the chart', 'the page after step 1');

    const { files } = collect([testWith({ steps: [fakeStep('Draw the chart', { attachments: [chart, picture] })] })]);

    expect(files).toEqual([{ path: 'tests/chromium-CF-01/01.jpg', source: { body: picture.body } }]);
  });

  /** A step that the test started with `test.step` has no number from `TestReport`, so the two counts can differ. */
  test('names the file by the place of the step in the report, not by the number in the name of the attachment', () => {
    const picture = fakeScreenshot(1, 'Open the contact page', 'the page after the first step of TestReport');
    const steps = [fakeStep('Prepare the data'), fakeStep('Open the contact page', { attachments: [picture] })];

    const { run, files } = collect([testWith({ steps })]);

    expect(run.tests[0]?.steps.map((step) => step.screenshot)).toEqual([undefined, 'tests/chromium-CF-01/02.jpg']);
    expect(files).toEqual([{ path: 'tests/chromium-CF-01/02.jpg', source: { body: picture.body } }]);
  });

  test('keeps the log of the last attempt and counts its WARN and ERROR lines', () => {
    const firstLog = { name: 'test-log.txt', contentType: 'text/plain', body: logOf('ERROR', 'ERROR', 'ERROR') };
    const lastLog = { name: 'test-log.txt', contentType: 'text/plain', body: logOf('INFO', 'WARN', 'INFO', 'WARN', 'ERROR') };
    const flaky = fakeTest({
      annotations: [ID_CF_01],
      results: [fakeResult({ status: 'failed', attachments: [firstLog] }), fakeResult({ retry: 1, attachments: [lastLog] })],
    });

    const { run, files } = collect([flaky]);

    expect(run.tests[0]).toMatchObject({ log: 'tests/chromium-CF-01/test-log.txt', logWarnings: 2, logErrors: 1 });
    expect(files).toEqual([{ path: 'tests/chromium-CF-01/test-log.txt', source: { body: lastLog.body } }]);
  });

  test('reads a log that Playwright gives as a path to a file', () => {
    const askedFor: string[] = [];
    const readFile = (path: string): Buffer => {
      askedFor.push(path);
      return logOf('WARN', 'ERROR', 'ERROR');
    };
    const log = { name: 'test-log.txt', contentType: 'text/plain', path: '/blob/resources/9f8e7d.txt' };

    const suite = fakeSuite([testWith({ attachments: [log] })]);

    const { run, files } = new SummaryCollector(HOST, readFile).collect(fakeConfig(), suite, fakeRunResult(), []);

    expect(askedFor).toEqual(['/blob/resources/9f8e7d.txt']);
    expect(run.tests[0]).toMatchObject({ logWarnings: 1, logErrors: 2 });
    expect(files).toEqual([{ path: 'tests/chromium-CF-01/test-log.txt', source: { file: '/blob/resources/9f8e7d.txt' } }]);
  });

  test('a test without a log has no link to a log and no counted lines', () => {
    const other = { name: 'trace.zip', contentType: 'application/zip', path: '/results/trace.zip' };

    const { run, files } = collect([testWith({ attachments: [other] })]);

    expect(run.tests[0]).toMatchObject({ logWarnings: 0, logErrors: 0 });
    expect(run.tests[0]?.log).toBeUndefined();
    expect(files).toEqual([]);
  });
});

test.describe('SummaryCollector: keys and order', () => {
  test('keeps both tests when two projects have a test with the same id', () => {
    const picture = fakeScreenshot(1, 'Open the contact page', 'a page');
    const steps = [fakeStep('Open the contact page', { attachments: [picture] })];
    const sameIdIn = (project: string): SourceTest => fakeTest({ project, annotations: [ID_CF_01], results: [fakeResult({ steps })] });

    const { run, files } = collect([sameIdIn('firefox'), sameIdIn('chromium')]);

    expect(run.tests.map((summary) => summary.key)).toEqual(['chromium-CF-01', 'firefox-CF-01']);
    expect(files.map((file) => file.path)).toEqual(['tests/chromium-CF-01/01.jpg', 'tests/firefox-CF-01/01.jpg']);
  });

  test('gives a number to the second test with the same id in one project', () => {
    const first = fakeTest({ annotations: [ID_CF_01], titles: ['CF-01 Send a message'], line: 10 });
    const second = fakeTest({ annotations: [ID_CF_01], titles: ['CF-01 Send a message again'], line: 20 });

    const { run } = collect([second, first]);

    expect(run.tests.map((summary) => [summary.key, summary.title])).toEqual([
      ['chromium-CF-01', 'CF-01 Send a message'],
      ['chromium-CF-01-2', 'CF-01 Send a message again'],
    ]);
  });

  test('gives a test without an id a row and a key that is made from its title', () => {
    const { run } = collect([fakeTest({ titles: ['Framework', 'parses "a | b" & more'] })]);

    expect(run.tests.map((summary) => [summary.id, summary.key])).toEqual([[undefined, 'chromium-Framework-parses-a-b-more']]);
  });

  test('puts the tests in the same order, whatever order Playwright gives them in', () => {
    const tests = [
      fakeTest({ project: 'firefox', annotations: [{ type: 'id', description: 'A-01' }], titles: ['A-01 First'] }),
      fakeTest({ project: 'chromium', titles: ['Beta without an id'] }),
      fakeTest({ project: 'chromium', titles: ['alpha without an id'] }),
      fakeTest({ project: 'chromium', annotations: [{ type: 'id', description: 'B-02' }], titles: ['B-02 Second'] }),
      fakeTest({ project: 'chromium', annotations: [{ type: 'id', description: 'A-10' }], titles: ['A-10 Tenth'] }),
      fakeTest({ project: 'chromium', annotations: [{ type: 'id', description: 'A-01' }], titles: ['A-01 First'] }),
    ];
    const order = (run: CollectedRun): string[] => run.run.tests.map((summary) => `${summary.project}: ${summary.title}`);

    const expected = [
      'chromium: A-01 First',
      'chromium: A-10 Tenth',
      'chromium: B-02 Second',
      // The tests without an id come after the tests with one. A capital letter does not move a title up.
      'chromium: alpha without an id',
      'chromium: Beta without an id',
      'firefox: A-01 First',
    ];
    expect(order(collect(tests))).toEqual(expected);
    expect(order(collect([...tests].reverse()))).toEqual(expected);
  });

  /** Line 3 is before line 20: the lines are numbers, not text. */
  test('puts tests with the same title in the order of their files, and then of their lines', () => {
    const tests = [
      fakeTest({ file: 'site/news.spec.ts', line: 5, titles: ['Opens the page'] }),
      fakeTest({ file: 'site/contact.spec.ts', line: 20, titles: ['Opens the page'] }),
      fakeTest({ file: 'site/contact.spec.ts', line: 3, titles: ['Opens the page'] }),
    ];
    const places = (run: CollectedRun): string[] => run.run.tests.map((summary) => `${summary.file}:${String(summary.line)}`);

    const expected = ['site/contact.spec.ts:3', 'site/contact.spec.ts:20', 'site/news.spec.ts:5'];
    expect(places(collect(tests))).toEqual(expected);
    expect(places(collect([...tests].reverse()))).toEqual(expected);
  });

  /** 3000 tests with only 3 different ids: the hardest case for the search of a free key. */
  test('gives every test of a big run its own key', () => {
    const tests = Array.from({ length: 3_000 }, (_, index) =>
      fakeTest({
        line: index + 1,
        annotations: [{ type: 'id', description: `LOAD-${String(index % 3)}` }],
        titles: [`LOAD case ${String(index)}`],
      }),
    );

    const { run } = collect(tests);

    expect(new Set(run.tests.map((summary) => summary.key.toLowerCase())).size).toBe(3_000);
  });
});
