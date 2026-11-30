import { en, Faker } from '@faker-js/faker';
import { expect, test } from '@playwright/test';
import { CONTACT_FIELDS, EMPTY_CONTACT_REQUEST, type ContactField, type ContactRequest } from '@site/data/contact-request';
import { ContactRequestBuilder } from '@site/data/contact-request-builder';
import { VisitorGenerator } from '@site/data/visitor-generator';

const REQUIRED_FIELDS: readonly ContactField[] = ['firstName', 'lastName', 'email', 'message'];
const OPTIONAL_FIELDS: readonly ContactField[] = ['company', 'phone', 'topic'];

function newBuilder(seed = 20261128): ContactRequestBuilder {
  return new ContactRequestBuilder(new VisitorGenerator(new Faker({ locale: [en], seed })));
}

/** The fields of a request that have a value. */
function filledFields(request: ContactRequest): readonly ContactField[] {
  return CONTACT_FIELDS.filter((field) => request[field] !== '');
}

test.describe('ContactRequestBuilder', () => {
  test('a new builder builds the form that nobody touched', () => {
    expect(newBuilder().build()).toEqual(EMPTY_CONTACT_REQUEST);
  });

  test('withRequiredFields fills the four fields with a star and nothing else', () => {
    const request = newBuilder().withRequiredFields().build();

    expect(filledFields(request)).toEqual(REQUIRED_FIELDS);
  });

  test('withOptionalFields fills the three fields without a star and nothing else', () => {
    const request = newBuilder().withOptionalFields().build();

    expect(filledFields(request)).toEqual(OPTIONAL_FIELDS);
  });

  test('the two methods together fill every field of the form', () => {
    const request = newBuilder().withRequiredFields().withOptionalFields().build();

    expect(filledFields(request)).toEqual(CONTACT_FIELDS);
  });

  test('with gives one field the given value and leaves the others as they were', () => {
    const before = newBuilder().withRequiredFields();

    const after = before.with('phone', '12');

    expect(after.build()).toEqual({ ...before.build(), phone: '12' });
  });

  test('withEmpty empties one field and leaves the others as they were', () => {
    const before = newBuilder().withRequiredFields().withOptionalFields();

    const after = before.withEmpty('email');

    expect(after.build()).toEqual({ ...before.build(), email: '' });
  });

  test('withSpacesOnly types spaces, so the field is not empty for a program', () => {
    const request = newBuilder().withSpacesOnly('firstName').build();

    expect(request.firstName).not.toBe('');
    expect(request.firstName.trim()).toBe('');
  });

  test('withAllFieldsEmpty goes back to the form that nobody touched', () => {
    const request = newBuilder().withRequiredFields().withOptionalFields().withAllFieldsEmpty().build();

    expect(request).toEqual(EMPTY_CONTACT_REQUEST);
  });

  test('from starts again from a ready request', () => {
    const ready: ContactRequest = { ...EMPTY_CONTACT_REQUEST, firstName: 'Ann', email: 'ann@example.com' };

    const request = newBuilder().withOptionalFields().from(ready).with('lastName', 'Lee').build();

    expect(request).toEqual({ ...ready, lastName: 'Lee' });
  });

  test('a builder never changes: a later step does not change what an earlier builder builds', () => {
    const valid = newBuilder().withRequiredFields();
    const validRequest = valid.build();

    valid.withEmpty('email').with('phone', 'abc').withAllFieldsEmpty();

    expect(valid.build()).toEqual(validRequest);
  });

  test('two branches from one builder do not disturb each other', () => {
    const valid = newBuilder().withRequiredFields();

    const noEmail = valid.withEmpty('email').build();
    const noMessage = valid.withEmpty('message').build();

    expect(noEmail.message).toBe(valid.build().message);
    expect(noMessage.email).toBe(valid.build().email);
  });

  test('build gives an object that cannot be changed', () => {
    expect(Object.isFrozen(newBuilder().withRequiredFields().build())).toBe(true);
  });

  test('the same seed builds the same request, another seed builds another one', () => {
    const request = newBuilder(7).withRequiredFields().withOptionalFields().build();

    expect(newBuilder(7).withRequiredFields().withOptionalFields().build()).toEqual(request);
    expect(newBuilder(8).withRequiredFields().withOptionalFields().build().email).not.toBe(request.email);
  });
});
