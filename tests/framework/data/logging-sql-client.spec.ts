import { expect, test } from '@playwright/test';
import { LoggingSqlClient, StubSqlClient, type SqlClient, type SqlRow } from '@framework';
import { TestLog } from '../../../src/framework/reporting/test-log';
import { loggedLines } from '../support/logged-lines';

const FIND_USERS = 'select id from users where role = $1 and active = $2';
const TWO_USERS: readonly SqlRow[] = [{ id: 1 }, { id: 2 }];

/** A database client whose every query fails with the given error, as a client without a connection does. */
class BrokenSqlClient implements SqlClient {
  constructor(private readonly failure: Error) {}

  query(): Promise<readonly SqlRow[]> {
    return Promise.reject(this.failure);
  }
}

test.describe('LoggingSqlClient', () => {
  test('returns the rows of the inner client as they are', async () => {
    const inner = new StubSqlClient([{ text: FIND_USERS, answer: () => TWO_USERS }]);
    const client = new LoggingSqlClient(inner, new TestLog().logger('SQL'));

    const rows = await client.query(FIND_USERS, ['admin', true]);

    expect(rows).toBe(TWO_USERS);
  });

  test('gives the text and the parameters of the query to the inner client', async () => {
    const inner = new StubSqlClient([{ text: FIND_USERS, answer: (params) => [{ role: params[0], active: params[1] }] }]);
    const client = new LoggingSqlClient(inner, new TestLog().logger('SQL'));

    const rows = await client.query(FIND_USERS, ['admin', true]);

    expect(rows).toEqual([{ role: 'admin', active: true }]);
  });

  test('writes the query, its parameters and the number of rows to the log', async () => {
    const log = new TestLog();
    const inner = new StubSqlClient([{ text: FIND_USERS, answer: () => TWO_USERS }]);

    await new LoggingSqlClient(inner, log.logger('SQL')).query(FIND_USERS, ['admin', true]);

    expect(loggedLines(log.text())).toEqual([
      { level: 'INFO', source: 'SQL', message: 'select id from users where role = $1 and active = $2 ["admin",true] -> 2 row(s)' },
    ]);
  });

  test('writes an empty list of parameters for a query without them', async () => {
    const log = new TestLog();
    const inner = new StubSqlClient([{ text: 'select 1', answer: () => [] }]);

    await new LoggingSqlClient(inner, log.logger('SQL')).query('select 1');

    expect(loggedLines(log.text()).map((line) => line.message)).toEqual(['select 1 [] -> 0 row(s)']);
  });

  test('writes the error of a failed query to the log and throws the same error', async () => {
    const log = new TestLog();
    const failure = new Error('The connection is lost');
    const client = new LoggingSqlClient(new BrokenSqlClient(failure), log.logger('SQL'));

    await expect(client.query('select 1', [5])).rejects.toBe(failure);

    expect(loggedLines(log.text())).toEqual([{ level: 'ERROR', source: 'SQL', message: 'select 1 [5] -> The connection is lost' }]);
  });
});
