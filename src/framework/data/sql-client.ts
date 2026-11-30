/** One row of a query result. A real driver gives no types for the columns, so a value is `unknown`. */
export type SqlRow = Readonly<Record<string, unknown>>;

/** A value that can be given to a query as a parameter (`$1`, `$2`, …). */
export type SqlValue = string | number | boolean | null;

/**
 * The port to a test-data database: anything that can run an SQL query.
 *
 * Repositories depend on this interface, not on a driver. A real project gives it an implementation
 * for its database (PostgreSQL, SQL Server). This project has no database, so it uses `StubSqlClient`.
 */
export interface SqlClient {
  query(text: string, params?: readonly SqlValue[]): Promise<readonly SqlRow[]>;
}
