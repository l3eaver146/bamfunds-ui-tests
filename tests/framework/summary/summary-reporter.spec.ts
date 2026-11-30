import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { expect, test } from '@playwright/test';
import SummaryReporter from '../../../src/framework/reporting/summary/summary-reporter';
import type { SummaryReporterOptions } from '../../../src/framework/reporting/summary/summary-reporter';
import type { Terminal } from '../../../src/framework/reporting/summary/terminal';
import { fakeConfig, fakeResult, fakeRunResult, fakeSuite, fakeTest } from './fake-run';
import { RecordingTerminal } from './recording-terminal';
import { filesIn } from './report-folder';

/** The first words of the two lines that the reporter can print. */
const REPORT_LINE = 'Summary report: ';
const PROBLEM_LINE = 'Summary report was not written. ';

/** Does what Playwright does with a reporter during a run of one passed test, and returns what the reporter printed. */
async function runWith(options: SummaryReporterOptions): Promise<RecordingTerminal> {
  const terminal = new RecordingTerminal();
  const reporter = new SummaryReporter(options, terminal);
  reporter.onBegin(fakeConfig(), fakeSuite([fakeTest()]));
  await reporter.onEnd(fakeRunResult());
  await reporter.onExit();
  return terminal;
}

test.describe('SummaryReporter: a normal run', () => {
  /** The printed path is short when it is inside the current folder. From the current folder it leads to the page. */
  test('writes the report and prints one line with the path of the start page', async ({}, testInfo) => {
    const folder = testInfo.outputPath('summary');

    const terminal = await runWith({ outputFolder: folder });

    const [line = ''] = terminal.printed();
    expect(terminal.printed()).toHaveLength(1);
    expect(line.startsWith(REPORT_LINE)).toBe(true);
    expect(resolve(line.slice(REPORT_LINE.length))).toBe(join(folder, 'summary.md'));
    expect(terminal.problems()).toEqual([]);
    const page = await readFile(join(folder, 'summary.md'), 'utf8');
    expect(page).toContain('**Run status: passed.** Tests: 1 (1 passed, 0 failed, 0 flaky, 0 skipped).');
  });

  test('starts a relative output folder at the folder of the config', async ({}, testInfo) => {
    const configDir = testInfo.outputPath('project');

    await runWith({ outputFolder: 'reports/summary', configDir });

    expect(await filesIn(join(configDir, 'reports'))).toContain('summary/summary.md');
  });

  test('writes to test-report/summary when the config names no folder', async ({}, testInfo) => {
    const configDir = testInfo.outputPath('project');

    await runWith({ configDir });

    expect(await filesIn(configDir)).toContain('test-report/summary/summary.md');
  });

  test('puts an error outside of tests into the report', async ({}, testInfo) => {
    const folder = testInfo.outputPath('summary');
    const reporter = new SummaryReporter({ outputFolder: folder }, new RecordingTerminal());
    reporter.onBegin(fakeConfig(), fakeSuite([fakeTest({ results: [fakeResult({ status: 'interrupted' })] })]));

    reporter.onError({ message: 'Error: a worker crashed' });
    await reporter.onEnd(fakeRunResult({ status: 'failed' }));

    const data: unknown = JSON.parse(await readFile(join(folder, 'summary.json'), 'utf8'));
    expect(data).toMatchObject({ status: 'failed', errors: ['Error: a worker crashed'], totals: { total: 1, failed: 1 } });
  });

  /** What Playwright 1.65.1 does when a global setup fails: an empty tree of tests, the error, the end of the run. */
  test('writes a report with the error when the run failed before any test', async ({}, testInfo) => {
    const folder = testInfo.outputPath('summary');
    const reporter = new SummaryReporter({ outputFolder: folder }, new RecordingTerminal());
    reporter.onBegin(fakeConfig(), fakeSuite([]));
    reporter.onError({ message: 'Error: the global setup is broken' });

    await reporter.onEnd(fakeRunResult({ status: 'failed' }));

    const page = await readFile(join(folder, 'summary.md'), 'utf8');
    expect(page).toContain('**Run status: failed.** Tests: 0 (0 passed, 0 failed, 0 flaky, 0 skipped).');
    expect(page).toContain('## Errors outside of tests\n\n```text\nError: the global setup is broken\n```');
  });

  /** `printsToStdio()` must give `false`: `true` would make Playwright switch off its own list of tests in the terminal. */
  test('leaves the progress of the run to the terminal reporter of Playwright', () => {
    const reporter = new SummaryReporter({}, new RecordingTerminal());

    expect(reporter.printsToStdio()).toBe(false);
  });

  /** A report of `--list` would replace the report of the last real run. */
  test('writes nothing when the tests are only listed', async ({}, testInfo) => {
    const configDir = testInfo.outputPath('project');

    const terminal = await runWith({ configDir, _mode: 'list' });

    expect(await filesIn(configDir)).toEqual([]);
    expect([...terminal.printed(), ...terminal.problems()]).toEqual([]);
  });
});

test.describe('SummaryReporter: a problem never fails the run', () => {
  /** A file stands where a folder must be, so the report folder cannot be made on any system. */
  test('does not throw when the output folder cannot be made, and says so in one line', async ({}, testInfo) => {
    const blocker = testInfo.outputPath('blocker');
    await writeFile(blocker, 'a file, not a folder');

    const terminal = await runWith({ outputFolder: join(blocker, 'summary') });

    const [line = ''] = terminal.problems();
    expect(terminal.problems()).toHaveLength(1);
    expect(line.startsWith(PROBLEM_LINE)).toBe(true);
    expect(line).toContain('blocker');
    expect(line).not.toContain('\n');
    expect(terminal.printed()).toEqual([]);
  });

  test('does not delete a folder with the files of somebody else, and says why', async ({}, testInfo) => {
    const folder = testInfo.outputPath('my-documents');
    await mkdir(folder, { recursive: true });
    await writeFile(join(folder, 'draft.txt'), 'an important text');

    const terminal = await runWith({ outputFolder: folder });

    expect(await filesIn(folder)).toEqual(['draft.txt']);
    expect(terminal.problems()).toHaveLength(1);
    expect(terminal.problems()[0]).toContain('Nothing was deleted.');
  });

  /**
   * Playwright 1.65.1 always calls `onBegin` first, with an empty tree when a global setup failed.
   * The reporter does not own that code, so it must also stay quiet when the call is missing.
   */
  test('does not throw when the run ended before it began', async ({}, testInfo) => {
    const terminal = new RecordingTerminal();
    const reporter = new SummaryReporter({ outputFolder: testInfo.outputPath('summary') }, terminal);

    await reporter.onEnd(fakeRunResult({ status: 'failed' }));
    await reporter.onExit();

    expect(terminal.problems()).toEqual([`${PROBLEM_LINE}The run ended before it started, so there is nothing to report.`]);
  });

  /** An error that leaves `onExit` makes Playwright end a green run with a failure. */
  test('does not throw when the terminal is closed, and the report is still there', async ({}, testInfo) => {
    const folder = testInfo.outputPath('summary');
    const closedPipe = (): never => {
      throw new Error('write EPIPE');
    };
    const closedTerminal: Terminal = { info: closedPipe, error: closedPipe };
    const reporter = new SummaryReporter({ outputFolder: folder }, closedTerminal);
    reporter.onBegin(fakeConfig(), fakeSuite([fakeTest()]));
    await reporter.onEnd(fakeRunResult());

    await expect(reporter.onExit()).resolves.toBeUndefined();
    expect(await filesIn(folder)).toContain('summary.md');
  });

  /** The two lines of the error are printed as one line. */
  test('does not throw when the collector fails on the tree of tests', async ({}, testInfo) => {
    const terminal = new RecordingTerminal();
    const reporter = new SummaryReporter({ outputFolder: testInfo.outputPath('summary') }, terminal);
    const brokenSuite = {
      allTests: (): never => {
        throw new Error('The tree of tests\nis broken.');
      },
    };

    reporter.onBegin(fakeConfig(), brokenSuite);
    await reporter.onEnd(fakeRunResult());
    await reporter.onExit();

    expect(terminal.problems()).toEqual([`${PROBLEM_LINE}The tree of tests is broken.`]);
  });
});
