import { expect, test } from '@playwright/test';
import { StubSqlClient, type CannedQuery } from '@framework';

const FIND_USER = 'select id, name from users where id = $1';
const COUNT_USERS = 'select count(*) as total from users';

const USERS: readonly CannedQuery[] = [
  { text: FIND_USER, answer: (params) => [{ id: params[0], name: 'Ann' }] },
  // The number of the parameters is put into the answer, so a test can see what the handler got.
  { text: COUNT_USERS, answer: (params) => [{ total: 2, params: params.length }] },
];

test.describe('StubSqlClient', () => {
  test('answers a query from its list with the rows of the handler', async () => {
    const rows = await new StubSqlClient(USERS).query(COUNT_USERS);

    expect(rows).toEqual([{ total: 2, params: 0 }]);
  });

  test('gives the parameters of the query to the handler', async () => {
    const rows = await new StubSqlClient(USERS).query(FIND_USER, [7]);

    expect(rows).toEqual([{ id: 7, name: 'Ann' }]);
  });

  test('rejects a query that is not on its list, and the error shows the query', async () => {
    const client = new StubSqlClient(USERS);

    await expect(client.query('delete from users')).rejects.toThrow('StubSqlClient has no answer for this query: delete from users');
  });

  test('knows a query only by its exact text, so a changed query never gets old rows', async () => {
    const client = new StubSqlClient(USERS);

    await expect(client.query(`${FIND_USER} and active = true`, [7])).rejects.toThrow('StubSqlClient has no answer for this query');
    await expect(client.query(FIND_USER.toUpperCase(), [7])).rejects.toThrow('StubSqlClient has no answer for this query');
  });
});
