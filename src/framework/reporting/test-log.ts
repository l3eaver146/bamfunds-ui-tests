import { formatLogLine } from './log-line';
import type { LogEntry, LogLevel, Logger } from './logger';

/**
 * The log of one test. It keeps the lines in memory, in the order they were written.
 *
 * A fixture creates one `TestLog` per test and attaches its text to the test result when the test ends.
 * Other classes do not get the `TestLog`. They get a `Logger` that is made by `logger(source)`.
 */
export class TestLog {
  private readonly entries: LogEntry[] = [];

  /** Makes a logger that marks its lines with `source`, for example `STEP`, `UI`, `NET` or `SQL`. */
  logger(source: string): Logger {
    return {
      info: (message) => {
        this.write('INFO', source, message);
      },
      warn: (message) => {
        this.write('WARN', source, message);
      },
      error: (message) => {
        this.write('ERROR', source, message);
      },
    };
  }

  /** The whole log as text, one line per entry. See `formatLogLine` for the format of a line. */
  text(): string {
    return this.entries.map((entry) => formatLogLine(entry)).join('\n');
  }

  private write(level: LogLevel, source: string, message: string): void {
    this.entries.push({ time: new Date(), level, source, message });
  }
}
