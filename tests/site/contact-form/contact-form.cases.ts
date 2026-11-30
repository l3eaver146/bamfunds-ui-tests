import type { ScenarioCard } from '@framework';
import type { ContactDataSet } from '@site/data/contact-request';
import type { ContactRequestBuilder } from '@site/data/contact-request-builder';
import type { ExpectedErrors } from '@site/models/field-error';
import { FIELD_REQUIRED, INVALID_PHONE } from '@site/data/error-texts';

/** What a case says about itself. The spec adds the area and the owner, which are the same for the whole file. */
type CaseCard = Omit<ScenarioCard, 'area' | 'owner'>;

export const REQUIRED_FIELDS = 'Task, scenario 2: required fields trigger validation errors';
const INVALID_INPUTS = 'Task, scenario 2: invalid inputs show correct error messages';

/**
 * A case where the page itself validates the form and shows an error under a field.
 *
 * A case is one valid request from the test-data table plus one change that makes it wrong.
 * So a reader sees at once what the case is about. The change must leave at least one field wrong, so the form is never valid at the click.
 */
export interface SiteValidationCase {
  readonly card: CaseCard;
  /** The valid request that the case starts from. */
  readonly baseline: ContactDataSet;
  /** What the case changes in the valid request. */
  change(request: ContactRequestBuilder): ContactRequestBuilder;
  /** The errors that the form must show. All the other fields must show no error. */
  readonly expected: ExpectedErrors;
}

export const SITE_VALIDATION_CASES: readonly SiteValidationCase[] = [
  {
    card: {
      id: 'CF-01',
      title: 'An empty form shows "required" under every field with a star',
      suite: 'smoke',
      severity: 'critical',
      requirement: REQUIRED_FIELDS,
    },
    baseline: 'all-fields',
    change: (request) => request.withAllFieldsEmpty(),
    expected: [
      { field: 'firstName', message: FIELD_REQUIRED },
      { field: 'lastName', message: FIELD_REQUIRED },
      { field: 'email', message: FIELD_REQUIRED },
      { field: 'message', message: FIELD_REQUIRED },
    ],
  },
  {
    card: {
      id: 'CF-02',
      title: 'Only First Name is empty: "required" under First Name',
      suite: 'regression',
      severity: 'high',
      requirement: REQUIRED_FIELDS,
    },
    baseline: 'all-fields',
    change: (request) => request.withEmpty('firstName'),
    expected: [{ field: 'firstName', message: FIELD_REQUIRED }],
  },
  {
    card: {
      id: 'CF-03',
      title: 'Only Last Name is empty: "required" under Last Name',
      suite: 'regression',
      severity: 'high',
      requirement: REQUIRED_FIELDS,
    },
    baseline: 'all-fields',
    change: (request) => request.withEmpty('lastName'),
    expected: [{ field: 'lastName', message: FIELD_REQUIRED }],
  },
  {
    card: {
      id: 'CF-04',
      title: 'Only E-mail Address is empty: "required" under E-mail Address',
      suite: 'regression',
      severity: 'high',
      requirement: REQUIRED_FIELDS,
    },
    baseline: 'all-fields',
    change: (request) => request.withEmpty('email'),
    expected: [{ field: 'email', message: FIELD_REQUIRED }],
  },
  {
    card: {
      id: 'CF-05',
      title: 'Only Your Message is empty: "required" under Your Message',
      suite: 'regression',
      severity: 'high',
      requirement: REQUIRED_FIELDS,
    },
    baseline: 'all-fields',
    change: (request) => request.withEmpty('message'),
    expected: [{ field: 'message', message: FIELD_REQUIRED }],
  },
  {
    card: {
      id: 'CF-06',
      title: 'A required field with only spaces counts as empty',
      suite: 'regression',
      severity: 'medium',
      requirement: REQUIRED_FIELDS,
    },
    baseline: 'all-fields',
    // The e-mail field is not here: the browser cuts the spaces of an e-mail input itself.
    change: (request) => request.withSpacesOnly('firstName').withSpacesOnly('lastName').withSpacesOnly('message'),
    expected: [
      { field: 'firstName', message: FIELD_REQUIRED },
      { field: 'lastName', message: FIELD_REQUIRED },
      { field: 'message', message: FIELD_REQUIRED },
    ],
  },
  {
    card: {
      id: 'CF-07',
      title: 'Letters in Phone Number: "Invalid phone number"',
      suite: 'regression',
      severity: 'high',
      requirement: INVALID_INPUTS,
    },
    baseline: 'all-fields',
    change: (request) => request.with('phone', 'abc'),
    expected: [{ field: 'phone', message: INVALID_PHONE }],
  },
  {
    card: {
      id: 'CF-08',
      title: 'A phone number of two digits is too short: "Invalid phone number"',
      suite: 'regression',
      severity: 'medium',
      requirement: INVALID_INPUTS,
    },
    baseline: 'all-fields',
    change: (request) => request.with('phone', '12'),
    expected: [{ field: 'phone', message: INVALID_PHONE }],
  },
  {
    card: {
      id: 'CF-09',
      title: 'Two different problems show two different errors, each under its own field',
      suite: 'regression',
      severity: 'medium',
      requirement: INVALID_INPUTS,
    },
    baseline: 'all-fields',
    change: (request) => request.withEmpty('firstName').with('phone', 'abc'),
    expected: [
      { field: 'firstName', message: FIELD_REQUIRED },
      { field: 'phone', message: INVALID_PHONE },
    ],
  },
  {
    card: {
      id: 'CF-10',
      title: 'Unusual but valid values get no error',
      suite: 'regression',
      severity: 'medium',
      requirement: INVALID_INPUTS,
    },
    baseline: 'all-fields',
    // Your Message stays empty on purpose: the form shows that it validated, and it cannot be sent.
    change: (request) =>
      request
        .with('firstName', 'Anne-Marie')
        .with('lastName', "O'Malley-Smith")
        .with('email', 'first.last+tag@example.com')
        .with('phone', '+1 312 555 0100')
        .with('topic', 'General')
        .withEmpty('message'),
    expected: [{ field: 'message', message: FIELD_REQUIRED }],
  },
  {
    card: {
      id: 'CF-11',
      title: 'The fields without a star may stay empty',
      suite: 'regression',
      severity: 'medium',
      requirement: REQUIRED_FIELDS,
    },
    baseline: 'required-only',
    // Your Message stays empty on purpose: the form shows that it validated, and it cannot be sent.
    change: (request) => request.withEmpty('message'),
    expected: [{ field: 'message', message: FIELD_REQUIRED }],
  },
];

/**
 * A case where the browser itself stops the form because the e-mail has a wrong format.
 * The page shows no error of its own in this case (see `ContactFormSteps.expectBrowserRejectedEmail`).
 */
export interface BrowserEmailCase {
  readonly card: CaseCard;
  /** The wrong e-mail. Everything else in the form is valid. */
  readonly email: string;
}

export const BROWSER_EMAIL_CASES: readonly BrowserEmailCase[] = [
  {
    card: {
      id: 'CF-12',
      title: 'The browser stops an e-mail without the at sign',
      suite: 'smoke',
      severity: 'critical',
      requirement: INVALID_INPUTS,
    },
    email: 'not-an-email',
  },
  {
    card: {
      id: 'CF-13',
      title: 'The browser stops an e-mail with nothing before the at sign',
      suite: 'regression',
      severity: 'high',
      requirement: INVALID_INPUTS,
    },
    email: '@example.com',
  },
  {
    card: {
      id: 'CF-14',
      title: 'The browser stops an e-mail with nothing after the at sign',
      suite: 'regression',
      severity: 'high',
      requirement: INVALID_INPUTS,
    },
    email: 'user@',
  },
];
