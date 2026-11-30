import { EMPTY_CONTACT_REQUEST, type ContactField, type ContactRequest } from './contact-request';
import type { VisitorGenerator } from './visitor-generator';

/**
 * Builds a `ContactRequest` step by step (a fluent builder).
 *
 *   builder.withRequiredFields().withEmpty('email').build()
 *
 * A builder never changes: every `with…` method returns a new builder.
 * So two tests, or two lines of one test, can start from the same builder and not disturb each other.
 */
export class ContactRequestBuilder {
  constructor(
    private readonly visitor: VisitorGenerator,
    private readonly values: ContactRequest = EMPTY_CONTACT_REQUEST,
  ) {}

  /** Starts again from a ready request, for example from a row of the test-data table. */
  from(request: ContactRequest): ContactRequestBuilder {
    return new ContactRequestBuilder(this.visitor, request);
  }

  /** Gives every field with a star a valid generated value. */
  withRequiredFields(): ContactRequestBuilder {
    const firstName = this.visitor.firstName();
    const lastName = this.visitor.lastName();
    return this.changed({
      firstName,
      lastName,
      email: this.visitor.email(firstName, lastName),
      message: this.visitor.message(),
    });
  }

  /** Gives every field without a star a valid generated value. */
  withOptionalFields(): ContactRequestBuilder {
    return this.changed({
      company: this.visitor.company(),
      phone: this.visitor.phone(),
      topic: this.visitor.topic(),
    });
  }

  with(field: ContactField, value: string): ContactRequestBuilder {
    return this.changed({ [field]: value });
  }

  withEmpty(field: ContactField): ContactRequestBuilder {
    return this.with(field, '');
  }

  /** Leaves every field empty, as in a form that nobody touched. */
  withAllFieldsEmpty(): ContactRequestBuilder {
    return this.from(EMPTY_CONTACT_REQUEST);
  }

  /** Types only spaces: the field looks filled for a program, but it is empty for a person. */
  withSpacesOnly(field: ContactField): ContactRequestBuilder {
    return this.with(field, '   ');
  }

  build(): ContactRequest {
    return Object.freeze({ ...this.values });
  }

  private changed(changes: Partial<ContactRequest>): ContactRequestBuilder {
    return new ContactRequestBuilder(this.visitor, { ...this.values, ...changes });
  }
}
