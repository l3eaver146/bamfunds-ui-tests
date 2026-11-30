import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import type { CollectedRun, EvidenceFile } from '../../../src/framework/reporting/summary/collected-run';
import type { TestSummary } from '../../../src/framework/reporting/summary/run-summary';
import { SummaryWriter } from '../../../src/framework/reporting/summary/summary-writer';
import { filesIn, followLinks } from './report-folder';
import { sampleRun, sampleTest } from './sample-summary';

/** A test with two steps that have a screenshot, and with a log. The files that its page links to come with it. */
function testWithEvidence(key: string): { test: TestSummary; files: EvidenceFile[] } {
  const test = sampleTest({
    key,
    steps: [
      { number: 1, title: 'Open the contact page', status: 'passed', durationMs: 850, screenshot: `tests/${key}/01.jpg` },
      { number: 2, title: 'Send the form', status: 'passed', durationMs: 1_500, screenshot: `tests/${key}/02.jpg` },
    ],
    log: `tests/${key}/test-log.txt`,
  });
  const files = [
    { path: `tests/${key}/01.jpg`, source: { body: Buffer.from(`${key}: the picture of step 1`) } },
    { path: `tests/${key}/02.jpg`, source: { body: Buffer.from(`${key}: the picture of step 2`) } },
    { path: `tests/${key}/test-log.txt`, source: { body: Buffer.from(`${key}: the log`) } },
  ];
  return { test, files };
}

/** A run of tests that all have evidence. */
function runWithEvidence(...keys: string[]): CollectedRun {
  const parts = keys.map((key) => testWithEvidence(key));
  return { run: sampleRun(parts.map((part) => part.test)), files: parts.flatMap((part) => part.files) };
}

test.describe('SummaryWriter: the files of a report', () => {
  test('writes the start page, the data file, a page per test and the evidence', async ({}, testInfo) => {
    const folder = testInfo.outputPath('summary');

    const startPage = await new SummaryWriter(folder).write(runWithEvidence('chromium-CF-01', 'chromium-CF-02'));

    expect(startPage).toBe(join(folder, 'summary.md'));
    expect(await filesIn(folder)).toEqual([
      'summary.json',
      'summary.md',
      'tests/chromium-CF-01.md',
      'tests/chromium-CF-01/01.jpg',
      'tests/chromium-CF-01/02.jpg',
      'tests/chromium-CF-01/test-log.txt',
      'tests/chromium-CF-02.md',
      'tests/chromium-CF-02/01.jpg',
      'tests/chromium-CF-02/02.jpg',
      'tests/chromium-CF-02/test-log.txt',
    ]);
  });

  test('writes the run into summary.json, with the status of the run at the top', async ({}, testInfo) => {
    const folder = testInfo.outputPath('summary');
    const collected = { run: sampleRun([sampleTest()], { status: 'interrupted' }), files: [] };

    await new SummaryWriter(folder).write(collected);

    const data: unknown = JSON.parse(await readFile(join(folder, 'summary.json'), 'utf8'));
    expect(data).toHaveProperty('status', 'interrupted');
    expect(data).toEqual(collected.run);
  });

  test('writes evidence from memory as it is, and copies evidence that is a file', async ({}, testInfo) => {
    const folder = testInfo.outputPath('summary');
    const sourceFile = testInfo.outputPath('step-picture.jpg');
    await writeFile(sourceFile, 'a picture from a file');
    const test = sampleTest({ log: 'tests/chromium-CF-01/test-log.txt' });
    const files = [
      { path: 'tests/chromium-CF-01/01.jpg', source: { file: sourceFile } },
      { path: 'tests/chromium-CF-01/test-log.txt', source: { body: Buffer.from('a log from memory') } },
    ];

    await new SummaryWriter(folder).write({ run: sampleRun([test]), files });

    await expect(readFile(join(folder, 'tests/chromium-CF-01/01.jpg'), 'utf8')).resolves.toBe('a picture from a file');
    await expect(readFile(join(folder, 'tests/chromium-CF-01/test-log.txt'), 'utf8')).resolves.toBe('a log from memory');
  });

  /** The start page has 2 links. Every test page has 4: back to the start page, 2 pictures and the log. */
  test('makes links that lead to written files, from every page', async ({}, testInfo) => {
    const folder = testInfo.outputPath('summary');

    await new SummaryWriter(folder).write(runWithEvidence('chromium-CF-01', 'chromium-CF-02'));

    expect(await followLinks(folder)).toEqual({ followed: 10, broken: [] });
  });

  /** The expected number of files: 2 start files, and a page, 2 pictures and a log for every test. */
  test('writes a big run: a page and a picture for each of 500 tests', async ({}, testInfo) => {
    const folder = testInfo.outputPath('summary');
    const keys = Array.from({ length: 500 }, (_, index) => `chromium-LOAD-${String(index)}`);

    await new SummaryWriter(folder).write(runWithEvidence(...keys));

    expect(await filesIn(folder)).toHaveLength(2 + 500 * 4);
  });

  test('stops with the name of the file when the source of the evidence is gone', async ({}, testInfo) => {
    const files = [{ path: 'tests/chromium-CF-01/01.jpg', source: { file: testInfo.outputPath('no-such-picture.jpg') } }];

    const writing = new SummaryWriter(testInfo.outputPath('summary')).write({ run: sampleRun([sampleTest()]), files });

    await expect(writing).rejects.toThrow(/no-such-picture\.jpg/);
  });

  test('refuses to write a file outside of its folder', async ({}, testInfo) => {
    const folder = testInfo.outputPath('reports', 'summary');
    const files = [{ path: '../stolen.txt', source: { body: Buffer.from('must not be written') } }];

    const writing = new SummaryWriter(folder).write({ run: sampleRun([sampleTest()]), files });

    await expect(writing).rejects.toThrow(/outside the report folder/);
    expect(await filesIn(testInfo.outputPath('reports'))).not.toContain('stolen.txt');
  });
});

test.describe('SummaryWriter: the old report and the files of other people', () => {
  test('removes the files of the last report before it writes the new one', async ({}, testInfo) => {
    const folder = testInfo.outputPath('summary');
    const writer = new SummaryWriter(folder);
    await writer.write(runWithEvidence('chromium-CF-01', 'chromium-OLD-99'));

    await writer.write(runWithEvidence('chromium-CF-01'));

    expect(await filesIn(folder)).toEqual([
      'summary.json',
      'summary.md',
      'tests/chromium-CF-01.md',
      'tests/chromium-CF-01/01.jpg',
      'tests/chromium-CF-01/02.jpg',
      'tests/chromium-CF-01/test-log.txt',
    ]);
  });

  /**
   * The first write stops in the middle: the page of the test is there, the start page is not.
   * `summary.json` is written first, so the folder is known as a folder of the report and can be cleaned.
   */
  test('replaces a report that was written only in part', async ({}, testInfo) => {
    const folder = testInfo.outputPath('summary');
    const writer = new SummaryWriter(folder);
    const lostPicture = { path: 'tests/chromium-OLD-99/01.jpg', source: { file: testInfo.outputPath('no-such-picture.jpg') } };
    await expect(writer.write({ run: sampleRun([sampleTest({ key: 'chromium-OLD-99' })]), files: [lostPicture] })).rejects.toThrow();
    expect(await filesIn(folder)).toContain('tests/chromium-OLD-99.md');

    await writer.write(runWithEvidence('chromium-CF-01'));

    expect(await filesIn(folder)).toEqual([
      'summary.json',
      'summary.md',
      'tests/chromium-CF-01.md',
      'tests/chromium-CF-01/01.jpg',
      'tests/chromium-CF-01/02.jpg',
      'tests/chromium-CF-01/test-log.txt',
    ]);
  });

  /** Two runs: the second one also deletes the report of the first one. */
  test('does not touch the folder of another report next to its own', async ({}, testInfo) => {
    const reports = testInfo.outputPath('test-report');
    await mkdir(join(reports, 'html'), { recursive: true });
    await writeFile(join(reports, 'html', 'index.html'), '<html>the HTML report</html>');
    const writer = new SummaryWriter(join(reports, 'summary'));

    await writer.write(runWithEvidence('chromium-CF-01'));
    await writer.write(runWithEvidence('chromium-CF-01'));

    await expect(readFile(join(reports, 'html', 'index.html'), 'utf8')).resolves.toBe('<html>the HTML report</html>');
  });

  test('refuses a folder with files that are not a report, and deletes nothing', async ({}, testInfo) => {
    const folder = testInfo.outputPath('my-documents');
    await mkdir(join(folder, 'letters'), { recursive: true });
    await writeFile(join(folder, 'letters', 'draft.txt'), 'an important text');

    const writing = new SummaryWriter(folder).write(runWithEvidence('chromium-CF-01'));

    await expect(writing).rejects.toThrow(/has files but no summary\.json.*Nothing was deleted/);
    expect(await filesIn(folder)).toEqual(['letters/draft.txt']);
    await expect(readFile(join(folder, 'letters', 'draft.txt'), 'utf8')).resolves.toBe('an important text');
  });

  test('writes into an empty folder that is already there', async ({}, testInfo) => {
    const folder = testInfo.outputPath('summary');
    await mkdir(folder, { recursive: true });

    await new SummaryWriter(folder).write(runWithEvidence('chromium-CF-01'));

    expect(await filesIn(folder)).toContain('summary.md');
  });
});
