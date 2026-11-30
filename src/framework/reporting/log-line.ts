import { stripVTControlCharacters } from 'node:util';
import type { LogEntry, LogLevel } from './logger';

/**
 * The text form of a log line: `time | LEVEL | SOURCE | message`.
 *
 *   2026-11-28T14:13:38.123Z | INFO  | STEP | START  1. Open the home page
 *
 * The first three columns never hold ` | `, so the message is everything after the third separator.
 * The time is always in the form that `Date.toISOString()` gives.
 *
 * A message always stays on one line. Every character that can start a new line is written as an escape:
 * a line break as `\n`, a carriage return that stands alone as `\r`, the two line separators of Unicode
 * as `\u2028` and `\u2029`. A backslash is written as `\\`.
 */
const LINE_PATTERN = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z) \| (INFO|WARN|ERROR) *\| (\S+) *\| (.*)$/;

/** What stands after the backslash of an escape, and the character that it means. */
const ESCAPED: Readonly<Record<string, string>> = { '\\': '\\', n: '\n', r: '\r', u2028: '\u2028', u2029: '\u2029' };

const LEVELS: Readonly<Record<string, LogLevel>> = { INFO: 'INFO', WARN: 'WARN', ERROR: 'ERROR' };

/** Makes the text of one log line. Colour codes of the terminal are removed from the message. */
export function formatLogLine(entry: LogEntry): string {
  const message = stripVTControlCharacters(entry.message)
    .replaceAll('\\', '\\\\')
    .replaceAll(/\r?\n/g, '\\n')
    .replaceAll('\r', '\\r')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029');
  return [entry.time.toISOString(), entry.level.padEnd(5), entry.source.padEnd(4), message].join(' | ');
}

/**
 * Reads one log line back. Returns `undefined` when the text is not a log line,
 * also when the time has the right form but a wrong number, for example month 13.
 * The escapes are read in one pass over the text, so `\\n` (a backslash and the letter n) is not read as a line break.
 */
export function parseLogLine(text: string): LogEntry | undefined {
  const [, time, levelName, source, escapedMessage] = LINE_PATTERN.exec(text) ?? [];
  const level = levelName === undefined ? undefined : LEVELS[levelName];
  if (time === undefined || level === undefined || source === undefined || escapedMessage === undefined) {
    return undefined;
  }
  const moment = new Date(time);
  if (Number.isNaN(moment.getTime())) {
    return undefined;
  }
  const message = escapedMessage.replaceAll(/\\(\\|n|r|u2028|u2029)/g, (escape, name: string) => ESCAPED[name] ?? escape);
  return { time: moment, level, source, message };
}
