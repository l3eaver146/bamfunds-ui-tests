import type { CannedQuery, SqlRow } from '@framework';
import type { ContactDataSet, ContactRequest } from './contact-request';
import type { ContactRequestBuilder } from './contact-request-builder';
import { SELECT_CONTACT_REQUEST } from './contact-request-repository';

/**
 * The content of the pretend `contact_requests` table.
 *
 * This project has no database. The seed stands in the place where a real project has one:
 * it makes the rows that `StubSqlClient` returns for the query of the repository.
 * To move to a real database, give the fixture a real `SqlClient` and delete this class.
 */
export class ContactRequestSeed {
  private readonly rows: readonly SqlRow[];

  constructor(builder: ContactRequestBuilder) {
    const requiredOnly = builder.withRequiredFields();
    this.rows = [
      this.row('required-only', requiredOnly.build()),
      this.row('all-fields', requiredOnly.withOptionalFields().build()),
    ];
  }

  /** The answer of the "database" to the query of `ContactRequestRepository`. */
  query(): CannedQuery {
    return {
      text: SELECT_CONTACT_REQUEST,
      answer: ([dataSet]) => this.rows.filter((row) => row.data_set === dataSet),
    };
  }

  private row(dataSet: ContactDataSet, request: ContactRequest): SqlRow {
    return {
      data_set: dataSet,
      first_name: request.firstName,
      last_name: request.lastName,
      email: request.email,
      company: request.company,
      phone: request.phone,
      topic: request.topic,
      message: request.message,
    };
  }
}
