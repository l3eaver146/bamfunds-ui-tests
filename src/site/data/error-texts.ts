/**
 * The error texts of the contact form.
 *
 * Source: the texts were seen on the site on 2026-11-28. The task gives no texts: it asks for
 * "correct error messages". So these two lines are the expected result that the tests protect from now on.
 * A change of a text on the site is a change that a person must look at.
 *
 * The contact form needs the full list too: it counts every known error text that the form shows.
 */
export const FIELD_REQUIRED = 'This field is required';
export const INVALID_PHONE = 'Invalid phone number';

/** Every error text that the contact form is known to show. */
export const KNOWN_ERROR_TEXTS = [FIELD_REQUIRED, INVALID_PHONE] as const;
