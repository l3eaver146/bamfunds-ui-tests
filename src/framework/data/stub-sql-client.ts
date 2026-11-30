import type { SqlClient, SqlRow, SqlValue } from './sql-client';

/** A query that `StubSqlClient` can answer, together with the way to build the answer. */
export interface CannedQuery {
  /** The SQL text. It must be the same constant that the repository sends. */
  readonly text: string;
  /** Returns the rows for the given parameter values. */
  answer(params: readonly SqlValue[]): readonly SqlRow[];
}

/**
 * A stand-in for a database client (a test stub, not a database).
 *
 * It does not parse SQL. It has a list of the queries it can answer and finds a query by its text.
 * A query that is not on the list is an error, so a changed query is never answered with old rows.
 */
export class StubSqlClient implements SqlClient {
  private readonly queries: ReadonlyMap<string, CannedQuery>;

  constructor(queries: readonly CannedQuery[]) {
    this.queries = new Map(queries.map((query) => [query.text, query]));
  }

  query(text: string, params: readonly SqlValue[] = []): Promise<readonly SqlRow[]> {
    const canned = this.queries.get(text);
    if (canned === undefined) {
      return Promise.reject(new Error(`StubSqlClient has no answer for this query: ${text}`));
    }
    return Promise.resolve(canned.answer(params));
  }
}
