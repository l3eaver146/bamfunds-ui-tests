import type { ContactField } from '@site/data/contact-request';

/** An error message that the contact form must show under a field. */
export interface FieldError {
  readonly field: ContactField;
  readonly message: string;
}

/**
 * The errors that a test expects, at least one.
 * The type has no empty list: a check of "no errors at all" would pass on a form that did not validate anything.
 */
export type ExpectedErrors = readonly [FieldError, ...FieldError[]];
