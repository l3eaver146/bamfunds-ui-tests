import { expect, test } from '@playwright/test';
import type { StepSummary } from '../../../src/framework/reporting/summary/run-summary';
import { renderSummary, renderTestPage } from '../../../src/framework/reporting/summary/summary-renderer';
import { blocksUnder, columnOf, linkTargetsOf, tableOf } from './markdown-reader';
import { sampleRun, sampleTest } from './sample-summary';

/** One test of every result, in the order of the table. */
const TESTS_OF_EVERY_RESULT = [
  sampleTest({ key: 'chromium-A-01', id: 'A-01', title: 'A-01 Green one' }),
  sampleTest({
    key: 'chromium-A-02',
    id: 'A-02',
    title: 'A-02 Broken one',
    status: 'failed',
    errors: ['Error: expected 1\n  received 2\n    at site/a.spec.ts:5:3'],
  }),
  sampleTest({
    key: 'chromium-A-03',
    id: 'A-03',
    title: 'A-03 Sometimes red',
    status: 'flaky',
    errors: ['TimeoutError: the button did not come'],
  }),
  sampleTest({ key: 'chromium-A-04', id: 'A-04', title: 'A-04 Too slow', status: 'timedOut' }),
  sampleTest({ key: 'chromium-A-05', id: 'A-05', title: 'A-05 Stopped', status: 'interrupted' }),
  sampleTest({ key: 'chromium-A-06', id: 'A-06', title: 'A-06 Left out', status: 'skipped' }),
];

/** How a time is written for a person. The key is the time in milliseconds. */
const DURATION_TEXTS: ReadonlyMap<number, string> = new Map([
  [0, '0 ms'],
  [850, '850 ms'],
  [1_000, '1.0 s'],
  [12_340, '12.3 s'],
  [59_960, '1 min 0 s'],
  [125_000, '2 min 5 s'],
  [3_840_000, '1 h 4 min'],
]);

const THREE_STEPS: readonly StepSummary[] = [
  { number: 1, title: 'Open the contact page', status: 'passed', durationMs: 850, screenshot: 'tests/chromium-CF-01/01.jpg' },
  {
    number: 2,
    title: 'Send the form',
    status: 'failed',
    durationMs: 1_500,
    error: 'Error: the button is disabled',
    screenshot: 'tests/chromium-CF-01/02.jpg',
  },
  { number: 3, title: 'Read the answer', status: 'skipped', durationMs: 0 },
];

test.describe('renderSummary: the facts of the run', () => {
  test('shows the status of the run and the number of tests by result', () => {
    const totals = { total: 7, passed: 3, failed: 2, flaky: 1, skipped: 1 };

    const page = renderSummary(sampleRun([sampleTest()], { status: 'failed', totals }));

    expect(page).toContain('**Run status: failed.** Tests: 7 (3 passed, 2 failed, 1 flaky, 1 skipped).');
  });

  test('shows when, how long and with what the run was made', () => {
    const page = renderSummary(sampleRun([sampleTest()]));

    expect(blocksUnder(page, '# Test run summary')[1]?.split('\n')).toEqual([
      '- **Started:** 2026-11-28 14:13:38 UTC',
      '- **Duration:** 1 min 5 s',
      '- **Playwright:** 1.65.1',
      '- **Node.js:** v22.13.0',
      '- **OS:** linux 6.8.0 (x64)',
      '- **Workers:** 2',
      '- **Projects:** chromium',
    ]);
  });

  test('says that a run has no tests, and draws no table', () => {
    const page = renderSummary(sampleRun([]));

    expect(blocksUnder(page, '## All tests')).toEqual(['The run has no tests.']);
  });

  test('shows the errors outside of tests, each in its own code block', () => {
    const errors = ['Error: a worker crashed', 'Error: no tests found'];

    const page = renderSummary(sampleRun([sampleTest()], { status: 'failed', errors }));

    expect(blocksUnder(page, '## Errors outside of tests')).toEqual([
      '```text\nError: a worker crashed\n```',
      '```text\nError: no tests found\n```',
    ]);
  });
});

test.describe('renderSummary: the table of tests', () => {
  test('gives a test one row with its id, title, tags, owner, status and time', () => {
    const table = tableOf(renderSummary(sampleRun([sampleTest()])));

    expect(table.header).toEqual(['ID', 'Title', 'Suite', 'Severity', 'Area', 'Owner', 'Status', 'Duration']);
    expect(table.rows).toEqual([
      ['CF-01', '[Send a message](tests/chromium-CF-01.md)', 'smoke', 'critical', 'contact-form', 'QA team', 'passed', '1.2 s'],
    ]);
  });

  /** `---:` in the line under the titles tells GitHub to align the cells of that column to the right. */
  test('puts the time at the right side of its column', () => {
    const page = renderSummary(sampleRun([sampleTest()]));

    expect(page).toContain('| --- | --- | --- | --- | --- | --- | --- | ---: |');
  });

  test('shows the describe blocks in the title, and the id only in its own column', () => {
    const inBlocks = sampleTest({ groups: ['Contact form', 'Validation'] });

    const table = tableOf(renderSummary(sampleRun([inBlocks])));

    expect(columnOf(table, 'Title')).toEqual(['[Contact form › Validation › Send a message](tests/chromium-CF-01.md)']);
  });

  /** A pipe without a backslash would add a ninth cell, and a line break would end the row. */
  test('keeps a title with a pipe and a line break in one cell', () => {
    const tricky = sampleTest({ id: undefined, key: 'chromium-tricky', title: 'Choose a | b\nand go on' });

    const table = tableOf(renderSummary(sampleRun([tricky])));

    expect(table.rows).toHaveLength(1);
    expect(table.rows[0]).toHaveLength(table.header.length);
    expect(columnOf(table, 'Title')).toEqual([String.raw`[Choose a \| b and go on](tests/chromium-tricky.md)`]);
  });

  test('shows the signs of Markdown and HTML in a title as plain text', () => {
    const title = 'Use *stars*, _lines_, [brackets], <b>tags</b> and `ticks`';
    const tricky = sampleTest({ id: undefined, key: 'chromium-tricky', title });

    const table = tableOf(renderSummary(sampleRun([tricky])));

    expect(columnOf(table, 'Title')).toEqual([
      String.raw`[Use \*stars\*, \_lines\_, \[brackets\], \<b\>tags\</b\> and \`ticks\`](tests/chromium-tricky.md)`,
    ]);
  });

  test('gives a test without an id a dash in the ID column and its whole title', () => {
    const noId = sampleTest({ id: undefined, key: 'chromium-Loose-check', title: 'Loose check' });

    const table = tableOf(renderSummary(sampleRun([noId])));

    expect(columnOf(table, 'ID')).toEqual(['—']);
    expect(columnOf(table, 'Title')).toEqual(['[Loose check](tests/chromium-Loose-check.md)']);
  });

  test('keeps a title that only looks like the id', () => {
    const idInside = sampleTest({ id: 'CF-01', title: 'Check that CF-01 is fixed' });

    const table = tableOf(renderSummary(sampleRun([idInside])));

    expect(columnOf(table, 'Title')).toEqual(['[Check that CF-01 is fixed](tests/chromium-CF-01.md)']);
  });

  test('puts a dash in the place of a missing tag or owner', () => {
    const bare = sampleTest({ suite: undefined, severity: undefined, areas: [], owner: undefined });

    const table = tableOf(renderSummary(sampleRun([bare])));

    expect(table.rows[0]?.slice(2, 6)).toEqual(['—', '—', '—', '—']);
  });

  test('writes all the areas of a test in one cell', () => {
    const table = tableOf(renderSummary(sampleRun([sampleTest({ areas: ['contact-form', 'validation'] })])));

    expect(columnOf(table, 'Area')).toEqual(['contact-form, validation']);
  });

  test('makes bold every status that a person must look at', () => {
    const table = tableOf(renderSummary(sampleRun(TESTS_OF_EVERY_RESULT)));

    expect(columnOf(table, 'Status')).toEqual(['passed', '**failed**', '**flaky**', '**timed out**', '**interrupted**', 'skipped']);
  });

  test('has no Project column when the run has one project', () => {
    const table = tableOf(renderSummary(sampleRun([sampleTest()])));

    expect(table.header).not.toContain('Project');
  });

  test('adds the Project column when the run has two projects', () => {
    const onChromium = sampleTest();
    const onFirefox = sampleTest({ key: 'firefox-CF-01', project: 'firefox' });
    const facts = { ...sampleRun([]).facts, projects: ['chromium', 'firefox'] };

    const table = tableOf(renderSummary(sampleRun([onChromium, onFirefox], { facts })));

    expect(columnOf(table, 'Project')).toEqual(['chromium', 'firefox']);
    expect(columnOf(table, 'Title')).toEqual(['[Send a message](tests/chromium-CF-01.md)', '[Send a message](tests/firefox-CF-01.md)']);
  });

  for (const [milliseconds, text] of DURATION_TEXTS) {
    test(`writes a time of ${String(milliseconds)} ms as "${text}"`, () => {
      const table = tableOf(renderSummary(sampleRun([sampleTest({ durationMs: milliseconds })])));

      expect(columnOf(table, 'Duration')).toEqual([text]);
    });
  }
});

test.describe('renderSummary: the list of problems', () => {
  test('lists the failed and flaky tests before the table, with the first line of the error', () => {
    const page = renderSummary(sampleRun(TESTS_OF_EVERY_RESULT, { status: 'failed' }));

    expect(blocksUnder(page, '## Failed and flaky tests')[0]?.split('\n')).toEqual([
      '- [A-02 Broken one](tests/chromium-A-02.md) (chromium): **failed**. Error: expected 1',
      '- [A-03 Sometimes red](tests/chromium-A-03.md) (chromium): **flaky**. TimeoutError: the button did not come',
      '- [A-04 Too slow](tests/chromium-A-04.md) (chromium): **timed out**',
      '- [A-05 Stopped](tests/chromium-A-05.md) (chromium): **interrupted**',
    ]);
    expect(page.indexOf('## Failed and flaky tests')).toBeLessThan(page.indexOf('## All tests'));
  });

  test('has no list of problems when every test passed or was skipped', () => {
    const page = renderSummary(sampleRun([sampleTest(), sampleTest({ key: 'chromium-CF-02', status: 'skipped' })]));

    expect(page).not.toContain('## Failed and flaky tests');
    expect(page).not.toContain('## Errors outside of tests');
  });

  test('cuts a long first line of an error', () => {
    const failed = sampleTest({ status: 'failed', errors: [`Error: ${'x'.repeat(300)}`] });

    const page = renderSummary(sampleRun([failed]));

    expect(blocksUnder(page, '## Failed and flaky tests')).toEqual([
      `- [CF-01 Send a message](tests/chromium-CF-01.md) (chromium): **failed**. Error: ${'x'.repeat(153)}…`,
    ]);
  });

  /** The start page has four links in the list of problems, then one link per row of the table. */
  test('links every test from inside the report folder, so the folder can be moved', () => {
    const page = renderSummary(sampleRun(TESTS_OF_EVERY_RESULT, { status: 'failed' }));

    expect(linkTargetsOf(page)).toEqual([
      'tests/chromium-A-02.md',
      'tests/chromium-A-03.md',
      'tests/chromium-A-04.md',
      'tests/chromium-A-05.md',
      'tests/chromium-A-01.md',
      'tests/chromium-A-02.md',
      'tests/chromium-A-03.md',
      'tests/chromium-A-04.md',
      'tests/chromium-A-05.md',
      'tests/chromium-A-06.md',
    ]);
  });
});

test.describe('renderTestPage', () => {
  test('starts with the title, the link back to the summary and the status', () => {
    const page = renderTestPage(sampleTest({ groups: ['Contact form'], status: 'timedOut', durationMs: 2_500, retries: 1 }));

    expect(page.split('\n\n').slice(0, 3)).toEqual([
      '# Contact form › CF-01 Send a message',
      '[Back to the summary](../summary.md)',
      '**Status: timed out.** Duration: 2.5 s. Retries: 1.',
    ]);
  });

  test('lists the facts of the test and its other annotations', () => {
    const page = renderTestPage(sampleTest({ annotations: [{ type: 'data-seed', description: '20261128' }, { type: 'slow' }] }));

    expect(page.split('\n\n')[3]?.split('\n')).toEqual([
      '- **ID:** CF-01',
      '- **Project:** chromium',
      '- **File:** site/contact.spec.ts:12',
      '- **Suite:** smoke',
      '- **Severity:** critical',
      '- **Area:** contact-form',
      '- **Owner:** QA team',
      '- **Requirement:** Task, point 3',
      '- **data-seed:** 20261128',
      '- **slow:** yes',
    ]);
  });

  test('leaves out a fact that the test does not have', () => {
    const bare = sampleTest({ id: undefined, suite: undefined, severity: undefined, areas: [], owner: undefined, requirement: undefined });

    const page = renderTestPage(bare);

    expect(page.split('\n\n')[3]?.split('\n')).toEqual(['- **Project:** chromium', '- **File:** site/contact.spec.ts:12']);
  });

  test('shows every step with its number, status, time, error and picture', () => {
    const page = renderTestPage(sampleTest({ status: 'failed', steps: THREE_STEPS }));

    expect(blocksUnder(page, '## Steps')).toEqual([
      '### 1. Open the contact page',
      'Status: passed. Duration: 850 ms.',
      '![The page after step 1](chromium-CF-01/01.jpg)',
      '### 2. Send the form',
      'Status: **failed**. Duration: 1.5 s.',
      '```text\nError: the button is disabled\n```',
      '![The page after step 2](chromium-CF-01/02.jpg)',
      '### 3. Read the answer',
      'Status: skipped. Duration: 0 ms.',
    ]);
  });

  /** The step has no measured time, so `Duration: 0 ms` would be a wrong fact. */
  test('shows a step that did not finish in bold and without a time', () => {
    const steps: readonly StepSummary[] = [{ number: 1, title: 'Wait for the answer', status: 'unfinished', durationMs: 0 }];

    const page = renderTestPage(sampleTest({ status: 'timedOut', steps }));

    expect(blocksUnder(page, '## Steps')).toEqual(['### 1. Wait for the answer', 'Status: **did not finish**.']);
  });

  test('writes every link from the folder of the page, so the folder can be moved', () => {
    const withLog = sampleTest({ steps: THREE_STEPS, log: 'tests/chromium-CF-01/test-log.txt' });

    const page = renderTestPage(withLog);

    expect(linkTargetsOf(page)).toEqual(['../summary.md', 'chromium-CF-01/01.jpg', 'chromium-CF-01/02.jpg', 'chromium-CF-01/test-log.txt']);
  });

  test('says that a test has no steps', () => {
    const page = renderTestPage(sampleTest());

    expect(blocksUnder(page, '## Steps')).toEqual(['The test has no steps.']);
  });

  test('shows the signs of Markdown in a step title as plain text', () => {
    const page = renderTestPage(sampleTest({ steps: [{ number: 1, title: 'Type <b> | *x*', status: 'passed', durationMs: 5 }] }));

    expect(blocksUnder(page, '## Steps')[0]).toBe(String.raw`### 1. Type \<b\> \| \*x\*`);
  });

  test('shows the errors of the test, each in its own code block', () => {
    const errors = ['Error: first', 'Error: second\n    at site/contact.spec.ts:20:5'];

    const page = renderTestPage(sampleTest({ status: 'failed', errors }));

    expect(blocksUnder(page, '## Errors')).toEqual([
      '```text\nError: first\n```',
      '```text\nError: second\n    at site/contact.spec.ts:20:5\n```',
    ]);
  });

  /** A fence of three backticks would end at the first line of the error, and the rest would be read as Markdown. */
  test('makes the fence of a code block longer than the backticks inside the error', () => {
    const page = renderTestPage(sampleTest({ status: 'failed', errors: ['Expected: ```js\nlet a;\n```'] }));

    expect(blocksUnder(page, '## Errors')).toEqual(['````text\nExpected: ```js\nlet a;\n```\n````']);
  });

  test('has no Errors and no Log part when the test has none', () => {
    const page = renderTestPage(sampleTest());

    expect(page).not.toContain('## Errors');
    expect(page).not.toContain('## Log');
  });

  test('links the log and says how many of its lines are warnings and errors', () => {
    const page = renderTestPage(sampleTest({ log: 'tests/chromium-CF-01/test-log.txt', logWarnings: 2, logErrors: 1 }));

    expect(blocksUnder(page, '## Log')).toEqual([
      '[test-log.txt](chromium-CF-01/test-log.txt). Lines with a warning: 2. Lines with an error: 1.',
    ]);
  });
});
