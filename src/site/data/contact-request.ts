/**
 * What a visitor writes in the "Get in touch" form.
 * Every value is a text. An empty text means "the visitor left the field empty".
 */
export interface ContactRequest {
  readonly firstName: string;
  readonly lastName: string;
  readonly email: string;
  readonly company: string;
  readonly phone: string;
  /** The visible text of the chosen option of the Topic list. */
  readonly topic: string;
  readonly message: string;
}

export type ContactField = keyof ContactRequest;

/** A field where the visitor types. Topic is not one: the visitor chooses it from a list. */
export type TypedContactField = Exclude<ContactField, 'topic'>;

/** The name of every field in step titles and messages, in the order of the form. */
export const CONTACT_FIELD_NAMES: Readonly<Record<ContactField, string>> = {
  firstName: 'First Name',
  lastName: 'Last Name',
  email: 'E-mail Address',
  company: 'Company/School Name',
  phone: 'Phone Number',
  topic: 'Topic',
  message: 'Your Message',
};

/** Every field of the form, in the order of the form. */
export const CONTACT_FIELDS: readonly ContactField[] = ['firstName', 'lastName', 'email', 'company', 'phone', 'topic', 'message'];

/** The form before the visitor touches it. */
export const EMPTY_CONTACT_REQUEST: ContactRequest = {
  firstName: '',
  lastName: '',
  email: '',
  company: '',
  phone: '',
  topic: '',
  message: '',
};

/** The ready sets of valid data that the test-data table has. */
export const CONTACT_DATA_SETS = ['all-fields', 'required-only'] as const;
export type ContactDataSet = (typeof CONTACT_DATA_SETS)[number];

/** One line about a request for a step title: what is typed where, and what stays empty. */
export function describeContactRequest(request: ContactRequest): string {
  const filled = CONTACT_FIELDS.filter((field) => request[field] !== '');
  const empty = CONTACT_FIELDS.filter((field) => request[field] === '');
  const parts = [
    ...filled.map((field) => `${CONTACT_FIELD_NAMES[field]} ${JSON.stringify(request[field])}`),
    ...(empty.length > 0 ? [`empty: ${empty.map((field) => CONTACT_FIELD_NAMES[field]).join(', ')}`] : []),
  ];
  return parts.join('; ');
}
