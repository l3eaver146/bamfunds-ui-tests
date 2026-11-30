import { expect, type TestInfo } from '@playwright/test';
import { loggedLines, type LoggedLine } from '../support/logged-lines';
import { test } from '../support/offline-test';
import { errorMessages } from '../support/test-errors';

/** The test of the second group stops with this error, and with no other. */
const FAILURE_ON_PURPOSE = 'This test fails on purpose';

/**
 * The lines of the log file that the test has got.
 * The name is written out, not imported: people open the file by this name in the HTML report.
 */
function attachedLog(testInfo: TestInfo): readonly LoggedLine[] {
  const logFiles = testInfo.attachments.filter((attachment) => attachment.name === 'test-log.txt');
  expect(logFiles.map((file) => file.contentType), 'The test has one log file, and it is a text').toEqual(['text/plain']);
  return loggedLines(logFiles[0]?.body?.toString('utf8') ?? '');
}

/**
 * The fixture attaches the log when it closes, and a fixture closes after the body of the test and after `afterEach`.
 * So a test cannot see its own log file, and `afterEach` cannot see it either.
 *
 * `afterAll` can. Playwright runs it after the fixtures of the last test of the group are closed,
 * and gives it the `testInfo` of that test. This is why each group has exactly one test.
 * A failed check in `afterAll` fails that test, so a missing log file makes the run red.
 */
test.describe('The testLog fixture, after a passed test', () => {
  test.afterAll(({}, testInfo) => {
    expect(attachedLog(testInfo)).toEqual([
      { level: 'INFO', source: 'TEST', message: 'START  attaches the log of the test as the text file "test-log.txt"' },
      { level: 'WARN', source: 'DEMO', message: 'A line from the body of the test' },
      { level: 'INFO', source: 'TEST', message: 'END    passed' },
    ]);
  });

  /** The file is not there yet while the test runs. The check of the file itself is in `afterAll` above. */
  test('attaches the log of the test as the text file "test-log.txt"', ({ testLog }, testInfo) => {
    testLog.logger('DEMO').warn('A line from the body of the test');

    expect(testInfo.attachments).toEqual([]);
  });
});

/**
 * A log is needed most when a test fails, so this group has a test that fails on purpose.
 *
 * `test.fail()` on the test would be too kind: it accepts any failure, also a failed check of the hook.
 * So the hook looks first. Only when the error and the log are right, it makes "failed" the expected result of the test.
 * With anything else the test stays unexpected and the run is red.
 */
test.describe('The testLog fixture, after a failed test', () => {
  /** `testInfo.fail()` is the same as `test.fail()` inside a test: from now on "failed" is the result that Playwright expects. */
  test.afterAll(({}, testInfo) => {
    expect(errorMessages(testInfo)).toEqual([`Error: ${FAILURE_ON_PURPOSE}`]);
    expect(attachedLog(testInfo)).toEqual([
      { level: 'INFO', source: 'TEST', message: 'START  attaches the log of a failed test too, and the last line tells the result' },
      { level: 'ERROR', source: 'DEMO', message: 'A line from the body of the test' },
      { level: 'INFO', source: 'TEST', message: 'END    failed' },
    ]);

    testInfo.fail();
  });

  // The list of the terminal shows this test as failed (✘), and the totals count it as passed: the failure is the wanted result.
  test('attaches the log of a failed test too, and the last line tells the result', ({ testLog }, testInfo) => {
    testLog.logger('DEMO').error('A line from the body of the test');
    expect(testInfo.attachments).toEqual([]);

    throw new Error(FAILURE_ON_PURPOSE);
  });
});
