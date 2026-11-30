import { RowReader, type SqlClient } from '@framework';
import type { ContactDataSet, ContactRequest } from './contact-request';
import { CONTACT_TOPICS } from './visitor-generator';

/** The query for one ready set of contact-form data. The stub client knows this text too. */
export const SELECT_CONTACT_REQUEST =
  'SELECT first_name, last_name, email, company, phone, topic, message FROM contact_requests WHERE data_set = $1';

/**
 * Gives tests ready `ContactRequest` objects from the test-data table.
 * A test never sees SQL or rows: it asks for a set by its name and gets a typed object.
 */
export class ContactRequestRepository {
  constructor(private readonly sql: SqlClient) {}

  async getByDataSet(dataSet: ContactDataSet): Promise<ContactRequest> {
    const rows = await this.sql.query(SELECT_CONTACT_REQUEST, [dataSet]);
    const [row] = rows;
    if (row === undefined || rows.length !== 1) {
      throw new Error(`contact_requests: the data set "${dataSet}" must have exactly one row, but it has ${String(rows.length)}`);
    }
    const reader = new RowReader(row, `contact_requests, data set "${dataSet}"`);
    return {
      firstName: reader.text('first_name'),
      lastName: reader.text('last_name'),
      email: reader.text('email'),
      company: reader.text('company'),
      phone: reader.text('phone'),
      topic: reader.oneOf('topic', ['', ...CONTACT_TOPICS]),
      message: reader.text('message'),
    };
  }
}
