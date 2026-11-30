import { expect, test } from '@playwright/test';
import { formatLogLine, parseLogLine } from '../../../src/framework/reporting/log-line';
import type { LogEntry, LogLevel } from '../../../src/framework/reporting/logger';

const TIME = new Date('2026-11-28T14:13:38.123Z');

/** A log entry with a fixed time, so the expected text of a line is a constant. */
function entryWith(message: string, level: LogLevel = 'INFO', source = 'STEP'): LogEntry {
  return { time: TIME, level, source, message };
}

/** Messages that must come back from the text form exactly as they were written. */
const ROUND_TRIP_MESSAGES: ReadonlyMap<string, string> = new Map([
  ['plain words', 'Open the home page'],
  ['the column separator', 'left | right | INFO | more'],
  ['a line break', 'first line\nsecond line'],
  ['a backslash', 'C:\\Users\\tester'],
  ['a backslash before the letter n', 'the folder C:\\new is not a line break'],
  ['a backslash right before a line break', 'one\\\ntwo'],
  ['two backslashes before the letter n', 'a\\\\nb'],
  ['a backslash at the end', 'ends with \\'],
  ['a backslash before the letter r', 'the folder C:\\reports is not a carriage return'],
  ['a backslash before the code of a line separator', 'the text \\u2028 is six characters'],
  ['spaces at both ends', '  padded  '],
  ['no characters', ''],
]);

/**
 * Line breaks that are not the usual `\n`. An editor or a terminal can start a new line at each of them,
 * and the dot of a JavaScript pattern stops at each of them, as it stops at `\n`.
 * They are written as escapes on purpose: the real characters would break the lines of this file too.
 */
const RARE_LINE_BREAKS: ReadonlyMap<string, string> = new Map([
  ['a carriage return without a line feed', 'first\rsecond'],
  ['the Unicode line separator', 'first\u2028second'],
  ['the Unicode paragraph separator', 'first\u2029second'],
]);

const NOT_LOG_LINES: ReadonlyMap<string, string> = new Map([
  ['plain words', 'just some text'],
  ['an empty text', ''],
  ['a line with an unknown level', '2026-11-28T14:13:38.123Z | DEBUG | STEP | Open the home page'],
  ['a line without the message column', '2026-11-28T14:13:38.123Z | INFO  | STEP'],
  ['a line whose first column is not a time', 'yesterday | INFO  | STEP | Open the home page'],
  ['a line whose time has the form of a time, but month 13', '2026-13-28T14:13:38.123Z | INFO  | STEP | Open the home page'],
]);

test.describe('formatLogLine', () => {
  test('writes the time, the level, the source and the message as four columns', () => {
    const line = formatLogLine(entryWith('START  1. Open the home page'));

    expect(line).toBe('2026-11-28T14:13:38.123Z | INFO  | STEP | START  1. Open the home page');
  });

  test('gives the level and the source a fixed width, so the columns stand in line', () => {
    expect(formatLogLine(entryWith('Click', 'WARN', 'UI'))).toBe('2026-11-28T14:13:38.123Z | WARN  | UI   | Click');
    expect(formatLogLine(entryWith('Click', 'ERROR', 'NET'))).toBe('2026-11-28T14:13:38.123Z | ERROR | NET  | Click');
  });

  test('keeps a message with line breaks on one line', () => {
    const line = formatLogLine(entryWith('first\nsecond\r\nthird'));

    expect(line).toBe('2026-11-28T14:13:38.123Z | INFO  | STEP | first\\nsecond\\nthird');
  });

  test('keeps a message with a rare line break on one line too', () => {
    const line = formatLogLine(entryWith('one\rtwo\u2028three\u2029four'));

    expect(line).toBe('2026-11-28T14:13:38.123Z | INFO  | STEP | one\\rtwo\\u2028three\\u2029four');
  });

  test('writes a backslash twice, so it cannot be mixed up with a written line break', () => {
    const line = formatLogLine(entryWith('C:\\new'));

    expect(line).toBe('2026-11-28T14:13:38.123Z | INFO  | STEP | C:\\\\new');
  });

  test('removes the colour codes of the terminal from the message', () => {
    const line = formatLogLine(entryWith('\u001b[31mExpected:\u001b[39m \u001b[2m1\u001b[22m'));

    expect(line).toBe('2026-11-28T14:13:38.123Z | INFO  | STEP | Expected: 1');
  });
});

test.describe('parseLogLine', () => {
  for (const [name, message] of ROUND_TRIP_MESSAGES) {
    test(`reads back a message with ${name}`, () => {
      const entry = entryWith(message);

      expect(parseLogLine(formatLogLine(entry))).toEqual(entry);
    });
  }

  for (const level of ['INFO', 'WARN', 'ERROR'] as const) {
    test(`reads back the level ${level} and a short source without the padding`, () => {
      const entry = entryWith('Click', level, 'UI');

      expect(parseLogLine(formatLogLine(entry))).toEqual(entry);
    });
  }

  test('reads a Windows line break back as a plain line break', () => {
    const entry = parseLogLine(formatLogLine(entryWith('one\r\ntwo')));

    expect(entry?.message).toBe('one\ntwo');
  });

  test('reads a message with colour codes back without them', () => {
    const entry = parseLogLine(formatLogLine(entryWith('\u001b[31mred\u001b[39m text')));

    expect(entry?.message).toBe('red text');
  });

  for (const [name, text] of NOT_LOG_LINES) {
    test(`returns undefined for ${name}`, () => {
      expect(parseLogLine(text)).toBeUndefined();
    });
  }

  for (const [name, message] of RARE_LINE_BREAKS) {
    test(`reads back a message with ${name}`, () => {
      const entry = entryWith(message);

      expect(parseLogLine(formatLogLine(entry))).toEqual(entry);
    });
  }
});
