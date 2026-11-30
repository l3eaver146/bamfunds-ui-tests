import { en, Faker } from '@faker-js/faker';
import { StubSqlClient, type SqlClient, type SqlRow, type SqlValue } from '@framework';
import { expect, test } from '@playwright/test';
import { CONTACT_DATA_SETS, CONTACT_FIELDS, type ContactField, type ContactRequest } from '@site/data/contact-request';
import { ContactRequestBuilder } from '@site/data/contact-request-builder';
import { ContactRequestRepository, SELECT_CONTACT_REQUEST } from '@site/data/contact-request-repository';
import { ContactRequestSeed } from '@site/data/contact-request-seed';
import { VisitorGenerator } from '@site/data/visitor-generator';

/** One call of `query`, as the fake client saw it. */
interface SentQuery {
  readonly text: string;
  readonly params: readonly SqlValue[];
}

/** A database client that answers every query with the same rows and remembers what it was asked. */
class FixedRowsSqlClient implements SqlClient {
  readonly sent: SentQuery[] = [];

  constructor(private readonly rows: readonly SqlRow[]) {}

  query(text: string, params: readonly SqlValue[] = []): Promise<readonly SqlRow[]> {
    this.sent.push({ text, params });
    return Promise.resolve(this.rows);
  }
}

/** A full row of the `contact_requests` table. */
const ROW: SqlRow = {
  data_set: 'all-fields',
  first_name: 'Ann',
  last_name: 'Lee',
  email: 'ann.lee@example.com',
  company: 'QA automation test',
  phone: '+1 312 555 0100',
  topic: 'General',
  message: 'Hello',
};

/** The repository on top of the same chain that the tests of the site use: seed, stub client, repository. */
function seededRepository(seed = 20261128): ContactRequestRepository {
  const builder = new ContactRequestBuilder(new VisitorGenerator(new Faker({ locale: [en], seed })));
  return new ContactRequestRepository(new StubSqlClient([new ContactRequestSeed(builder).query()]));
}

function filledFields(request: ContactRequest): readonly ContactField[] {
  return CONTACT_FIELDS.filter((field) => request[field] !== '');
}

test.describe('ContactRequestRepository', () => {
  test('sends its query with the name of the data set as the only parameter', async () => {
    const client = new FixedRowsSqlClient([ROW]);

    await new ContactRequestRepository(client).getByDataSet('all-fields');

    expect(client.sent).toEqual([{ text: SELECT_CONTACT_REQUEST, params: ['all-fields'] }]);
  });

  test('turns a row into a typed request, column by column', async () => {
    const request = await new ContactRequestRepository(new FixedRowsSqlClient([ROW])).getByDataSet('all-fields');

    expect(request).toEqual({
      firstName: 'Ann',
      lastName: 'Lee',
      email: 'ann.lee@example.com',
      company: 'QA automation test',
      phone: '+1 312 555 0100',
      topic: 'General',
      message: 'Hello',
    });
  });

  test('refuses a data set with no row', async () => {
    const repository = new ContactRequestRepository(new FixedRowsSqlClient([]));

    await expect(repository.getByDataSet('all-fields')).rejects.toThrow('the data set "all-fields" must have exactly one row, but it has 0');
  });

  test('refuses a data set with two rows', async () => {
    const repository = new ContactRequestRepository(new FixedRowsSqlClient([ROW, ROW]));

    await expect(repository.getByDataSet('all-fields')).rejects.toThrow('must have exactly one row, but it has 2');
  });

  test('refuses a row where a column is not a text, and names the column', async () => {
    const repository = new ContactRequestRepository(new FixedRowsSqlClient([{ ...ROW, email: null }]));

    await expect(repository.getByDataSet('all-fields')).rejects.toThrow('column "email" must be a text');
  });

  test('refuses a row with a topic that the form does not have, and names the column', async () => {
    const repository = new ContactRequestRepository(new FixedRowsSqlClient([{ ...ROW, topic: 'Careers' }]));

    await expect(repository.getByDataSet('all-fields')).rejects.toThrow('column "topic" must be one of');
  });
});

test.describe('ContactRequestSeed with ContactRequestRepository', () => {
  test('has exactly one row for every data set that the tests may ask for', async () => {
    const repository = seededRepository();

    for (const dataSet of CONTACT_DATA_SETS) {
      await expect(repository.getByDataSet(dataSet), `data set "${dataSet}"`).resolves.toEqual(
        expect.objectContaining({ firstName: expect.any(String), email: expect.any(String) }),
      );
    }
  });

  test('"all-fields" has a value in every field of the form', async () => {
    const request = await seededRepository().getByDataSet('all-fields');

    expect(filledFields(request)).toEqual(CONTACT_FIELDS);
  });

  test('"required-only" has a value only in the four fields with a star', async () => {
    const request = await seededRepository().getByDataSet('required-only');

    expect(filledFields(request)).toEqual(['firstName', 'lastName', 'email', 'message']);
  });

  test('the two data sets describe the same visitor', async () => {
    const repository = seededRepository();

    const all = await repository.getByDataSet('all-fields');
    const requiredOnly = await repository.getByDataSet('required-only');

    expect({ ...all, company: '', phone: '', topic: '' }).toEqual(requiredOnly);
  });

  test('gives the same request for the same seed and another request for another seed', async () => {
    const request = await seededRepository(7).getByDataSet('all-fields');

    expect(await seededRepository(7).getByDataSet('all-fields')).toEqual(request);
    expect((await seededRepository(8).getByDataSet('all-fields')).email).not.toBe(request.email);
  });
});
