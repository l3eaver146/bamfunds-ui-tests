import type { Faker } from '@faker-js/faker';

/** The options of the Topic list of the contact form, by their visible text. */
export const CONTACT_TOPICS = ['General', 'Media Requests', 'Investor Relations', 'Request a Campus Visit', 'Employment Verification'] as const;

/**
 * Makes valid values for the fields of the contact form.
 *
 * The random part comes from Faker with a seed, so the same seed gives the same visitor.
 * Every value is safe for a live site: the e-mail is on `example.com` (a domain kept for examples),
 * and the phone is in the 555-01xx range, which is kept for fiction.
 */
export class VisitorGenerator {
  constructor(private readonly faker: Faker) {}

  firstName(): string {
    return this.faker.person.firstName();
  }

  lastName(): string {
    return this.faker.person.lastName();
  }

  email(firstName: string, lastName: string): string {
    return this.faker.internet.email({ firstName, lastName, provider: 'example.com' }).toLowerCase();
  }

  phone(): string {
    return `+1 312 555 01${this.faker.string.numeric(2)}`;
  }

  topic(): string {
    return this.faker.helpers.arrayElement(CONTACT_TOPICS);
  }

  /** A fixed text. If a person ever reads it, it says what it is. */
  company(): string {
    return 'QA automation test';
  }

  /** A fixed text. If a person ever reads it, it says what it is. */
  message(): string {
    return 'Automated UI test. This message must never be sent. Please ignore it.';
  }
}
