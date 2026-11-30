/** How important a log line is. */
export type LogLevel = 'INFO' | 'WARN' | 'ERROR';

/** One line of the log of a test. */
export interface LogEntry {
  readonly time: Date;
  readonly level: LogLevel;
  /** The part of the project that wrote the line: `TEST`, `STEP`, `UI`, `NET` or `SQL`. */
  readonly source: string;
  readonly message: string;
}

/**
 * Writes lines to the log of a test.
 * A class that needs to log gets a `Logger` through its constructor.
 */
export interface Logger {
  info(message: string): void;
  warn(message: string): void;
  error(message: string): void;
}
