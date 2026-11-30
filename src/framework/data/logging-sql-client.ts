import type { Logger } from '../reporting/logger';
import type { SqlClient, SqlRow, SqlValue } from './sql-client';

/**
 * Writes every query of another client to the log (the decorator pattern).
 *
 * It has the same interface as the client inside it, so a repository does not know about the log.
 * A real project keeps one database client per worker process and wraps it like this for every test.
 */
export class LoggingSqlClient implements SqlClient {
  constructor(
    private readonly inner: SqlClient,
    private readonly log: Logger,
  ) {}

  async query(text: string, params: readonly SqlValue[] = []): Promise<readonly SqlRow[]> {
    const call = `${text} ${JSON.stringify(params)}`;
    try {
      const rows = await this.inner.query(text, params);
      this.log.info(`${call} -> ${String(rows.length)} row(s)`);
      return rows;
    } catch (error) {
      this.log.error(`${call} -> ${error instanceof Error ? error.message : String(error)}`);
      throw error;
    }
  }
}
