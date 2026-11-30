import { parseLogLine } from '../../../src/framework/reporting/log-line';
import type { LogLevel } from '../../../src/framework/reporting/logger';

/** A log line without its time, so a test can compare it with a fixed value. */
export interface LoggedLine {
  readonly level: LogLevel;
  readonly source: string;
  readonly message: string;
}

/**
 * Reads the text of a log back into lines.
 * A line that does not have the format of the log is an error: a test must not skip it without a word.
 */
export function loggedLines(logText: string): readonly LoggedLine[] {
  if (logText === '') {
    return [];
  }
  return logText.split('\n').map((line) => {
    const entry = parseLogLine(line);
    if (entry === undefined) {
      throw new Error(`This line of the log does not have the format of a log line: ${JSON.stringify(line)}`);
    }
    return { level: entry.level, source: entry.source, message: entry.message };
  });
}
