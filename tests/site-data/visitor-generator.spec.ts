import { en, Faker } from '@faker-js/faker';
import { expect, test } from '@playwright/test';
import { CONTACT_TOPICS, VisitorGenerator } from '@site/data/visitor-generator';

/**
 * A valid e-mail address as the HTML standard describes it. Browsers use this rule for `<input type="email">`.
 * Source: https://html.spec.whatwg.org/multipage/input.html#valid-e-mail-address
 */
const HTML_VALID_EMAIL =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

/** The phone numbers 555-0100 to 555-0199 are kept for fiction, so no real person has one. */
const FICTION_PHONE = /^\+1 312 555 01\d{2}$/;

/** How many different visitors the checks of "every value" look at. */
const MANY = 2_000;

/** Everything that the generator makes for one visitor. */
interface Visitor {
  readonly firstName: string;
  readonly lastName: string;
  readonly email: string;
  readonly phone: string;
  readonly topic: string;
  readonly company: string;
  readonly message: string;
}

function visitorFor(seed: number): Visitor {
  const generator = new VisitorGenerator(new Faker({ locale: [en], seed }));
  const firstName = generator.firstName();
  const lastName = generator.lastName();
  return {
    firstName,
    lastName,
    email: generator.email(firstName, lastName),
    phone: generator.phone(),
    topic: generator.topic(),
    company: generator.company(),
    message: generator.message(),
  };
}

const manyVisitors: readonly Visitor[] = Array.from({ length: MANY }, (_unused, seed) => visitorFor(seed));

test.describe('VisitorGenerator', () => {
  test('makes the same visitor from the same seed', () => {
    expect(visitorFor(20261128)).toEqual(visitorFor(20261128));
  });

  test('makes another visitor from another seed', () => {
    expect(visitorFor(1).email).not.toBe(visitorFor(2).email);
  });

  /** Two visitors can get the same name by chance, so the check is "almost all", not "all". */
  test('makes many different visitors, not a few that repeat', () => {
    const emails = new Set(manyVisitors.map((visitor) => visitor.email));

    expect(emails.size).toBeGreaterThan(MANY * 0.95);
  });

  test('always makes an e-mail that a browser accepts', () => {
    expect(manyVisitors.filter((visitor) => !HTML_VALID_EMAIL.test(visitor.email))).toEqual([]);
  });

  test('always makes an e-mail on example.com, in lower case', () => {
    const wrong = manyVisitors.filter((visitor) => !visitor.email.endsWith('@example.com') || visitor.email !== visitor.email.toLowerCase());

    expect(wrong).toEqual([]);
  });

  test('always makes a phone number from the range that is kept for fiction', () => {
    expect(manyVisitors.filter((visitor) => !FICTION_PHONE.test(visitor.phone))).toEqual([]);
  });

  test('always makes a first and a last name with no spaces around them', () => {
    const wrong = manyVisitors.filter(
      (visitor) =>
        visitor.firstName === '' ||
        visitor.lastName === '' ||
        visitor.firstName !== visitor.firstName.trim() ||
        visitor.lastName !== visitor.lastName.trim(),
    );

    expect(wrong).toEqual([]);
  });

  test('chooses the topic from the options of the form, and uses every option', () => {
    const topics = new Set(manyVisitors.map((visitor) => visitor.topic));

    expect([...topics].sort()).toEqual([...CONTACT_TOPICS].sort());
  });

  test('says in the company and in the message that the text comes from an automated test', () => {
    const visitor = visitorFor(1);

    expect(visitor.company).toBe('QA automation test');
    expect(visitor.message).toContain('Automated UI test');
    expect(visitor.message).toContain('must never be sent');
  });
});
