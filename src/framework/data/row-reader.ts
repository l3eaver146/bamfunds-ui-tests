import type { SqlRow } from './sql-client';

/**
 * Reads typed values from one row of a query result.
 *
 * A row comes from outside the program, so the compiler cannot know what is in it.
 * `RowReader` checks every value when it is read. A wrong column is a clear error, not a wrong test.
 */
export class RowReader {
  constructor(
    private readonly row: SqlRow,
    /** Where the row comes from, for error messages. For example the name of the table. */
    private readonly origin: string,
  ) {}

  /** The text in a column. */
  text(column: string): string {
    const value = this.row[column];
    if (typeof value !== 'string') {
      throw new Error(`${this.origin}: column "${column}" must be a text, but it is ${this.shown(value)}`);
    }
    return value;
  }

  /** The text in a column that may hold only one of the allowed values. */
  oneOf<Allowed extends string>(column: string, allowed: readonly Allowed[]): Allowed {
    const value = this.text(column);
    const match = allowed.find((candidate) => candidate === value);
    if (match === undefined) {
      throw new Error(`${this.origin}: column "${column}" must be one of ${JSON.stringify(allowed)}, but it is "${value}"`);
    }
    return match;
  }

  /** A value as text for an error message. `JSON.stringify` cannot write a `bigint`, which a database driver gives for a 64-bit number. */
  private shown(value: unknown): string {
    return typeof value === 'bigint' ? String(value) : JSON.stringify(value);
  }
}
