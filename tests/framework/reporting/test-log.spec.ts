import { expect, test } from '@playwright/test';
import { parseLogLine } from '../../../src/framework/reporting/log-line';
import { TestLog } from '../../../src/framework/reporting/test-log';
import { loggedLines } from '../support/logged-lines';

test.describe('TestLog', () => {
  test('gives an empty text when nothing was written', () => {
    expect(new TestLog().text()).toBe('');
  });

  test('keeps the lines in the order they were written, also when two loggers write in turn', () => {
    const log = new TestLog();
    const steps = log.logger('STEP');
    const actions = log.logger('UI');

    steps.info('first');
    actions.info('second');
    steps.info('third');

    expect(loggedLines(log.text()).map((line) => line.message)).toEqual(['first', 'second', 'third']);
  });

  test('marks a line with the level of the method that wrote it', () => {
    const log = new TestLog();
    const logger = log.logger('NET');

    logger.info('a request went on');
    logger.warn('a request was stopped');
    logger.error('a request failed');

    expect(loggedLines(log.text())).toEqual([
      { level: 'INFO', source: 'NET', message: 'a request went on' },
      { level: 'WARN', source: 'NET', message: 'a request was stopped' },
      { level: 'ERROR', source: 'NET', message: 'a request failed' },
    ]);
  });

  test('marks a line with the source of the logger that wrote it', () => {
    const log = new TestLog();

    log.logger('SQL').info('select 1');
    log.logger('STEP').info('Open the page');

    expect(loggedLines(log.text()).map((line) => line.source)).toEqual(['SQL', 'STEP']);
  });

  test('writes one line of text for one message, also for a message with line breaks', () => {
    const log = new TestLog();
    const logger = log.logger('STEP');

    logger.error('Expected: 1\nReceived: 2');
    logger.info('next');

    expect(log.text().split('\n')).toHaveLength(2);
    expect(loggedLines(log.text()).map((line) => line.message)).toEqual(['Expected: 1\nReceived: 2', 'next']);
  });

  test('gives every line the time when it was written', () => {
    const before = Date.now();
    const log = new TestLog();
    log.logger('STEP').info('now');
    const after = Date.now();

    const time = parseLogLine(log.text())?.time.getTime();

    expect(time).toBeGreaterThanOrEqual(before);
    expect(time).toBeLessThanOrEqual(after);
  });
});
