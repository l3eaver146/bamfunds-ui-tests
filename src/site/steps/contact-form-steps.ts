import { expect } from '@playwright/test';
import { step, type NetworkLock, type StepHost, type StepOptions, type StepRunner } from '@framework';
import {
  CONTACT_FIELDS,
  CONTACT_FIELD_NAMES,
  describeContactRequest,
  type ContactRequest,
  type TypedContactField,
} from '@site/data/contact-request';
import type { ExpectedErrors } from '@site/models/field-error';
import type { ContactUsPage } from '@site/pages/contact-us-page';

/** The form is higher than the browser window, so these steps take a picture of the whole page. */
const WHOLE_FORM: StepOptions = { picture: 'full-page' };

/**
 * What a visitor does and sees in the "Get in touch" form.
 *
 * The site is a live site of a real company, so these steps never let the form be sent:
 * `submit` takes the browser offline before the click.
 */
export class ContactFormSteps implements StepHost {
  constructor(
    readonly report: StepRunner,
    private readonly contactUs: ContactUsPage,
    private readonly network: NetworkLock,
  ) {}

  @step((request: ContactRequest) => `Fill the contact form. ${describeContactRequest(request)}`, WHOLE_FORM)
  async fill(request: ContactRequest): Promise<void> {
    await this.contactUs.form.fill(request);
  }

  /**
   * The order of the lines matters.
   * Soon after it opens, the page asks reCAPTCHA for a token by itself. The step waits for this request first:
   * after it, a new request of this kind can come only from the click, and it means "the page is sending".
   * Then the browser goes offline: client-side validation needs no network, and a form that passes it still cannot be sent.
   * The count of the browser's "invalid" events starts before the click, so a check after the click knows what the click did.
   */
  @step('Go offline and click "Submit"')
  async submit(): Promise<void> {
    await expect
      .poll(() => this.network.pageLoadWrites(), 'The page must make its own reCAPTCHA request before the click')
      .not.toEqual([]);
    await this.network.goOffline();
    await this.contactUs.form.email.input.startCountingInvalidEvents();
    await this.contactUs.form.submit.click();
  }

  @step((field: TypedContactField, value: string) => `Type ${JSON.stringify(value)} into the field "${CONTACT_FIELD_NAMES[field]}"`)
  async typeInto(field: TypedContactField, value: string): Promise<void> {
    await this.contactUs.form.input(field).fill(value);
  }

  /**
   * The order of the checks matters.
   * The errors that must be there come first. These checks wait, so after them the form has finished its validation.
   * Only then "no error under the other fields" means something: the form has validated, and it found nothing wrong there.
   * The last check counts the error texts of the whole form. It also covers a field whose own error locator could never match.
   *
   * In CF-15 the second call starts with an error that was already there, so its first check does not wait.
   * There the check that waits is "no error" under the corrected field: its error stays until the page validates again.
   *
   * A limit: the error locator of a field is proven only by a case that expects an error under it.
   * No case does for Company/School Name and Topic (docs/prove-it-fails.md, "What these checks do not prove").
   */
  @step(
    (expected: ExpectedErrors) =>
      `Check the errors of the form. ${expected.map((error) => `${CONTACT_FIELD_NAMES[error.field]}: "${error.message}"`).join('; ')}; no error under the other fields`,
    WHOLE_FORM,
  )
  async expectErrors(expected: ExpectedErrors): Promise<void> {
    const form = this.contactUs.form;
    for (const { field, message } of expected) {
      await expect(form.field(field).error.locator, `The field "${CONTACT_FIELD_NAMES[field]}" must show the error "${message}"`).toHaveText(
        message,
      );
    }
    const fieldsWithError = expected.map((error) => error.field);
    for (const field of CONTACT_FIELDS.filter((name) => !fieldsWithError.includes(name))) {
      await expect(form.field(field).error.locator, `The field "${CONTACT_FIELD_NAMES[field]}" must show no error`).toBeHidden();
    }
    await expect(
      form.visibleErrorTexts.locator,
      `The form must show exactly ${String(expected.length)} known error text(s) in all, one for each expected error`,
    ).toHaveCount(expected.length);
  }

  /**
   * A wrong e-mail format is stopped by the browser, not by the page: the page gets no "submit" event.
   * The browser moves the focus to the wrong field and shows a bubble that is not a part of the page.
   * The words of the bubble are different in every browser, so the test checks the state that causes the bubble.
   * The words are not compared, but `validity()` writes them to the log.
   * The page itself shows no error: the browser stopped the form before the page could check anything.
   * So no field has an error paragraph under it, whatever its text is, and no known error text is anywhere in the form.
   *
   * Each check can be true only because of the click. The count of "invalid" events started in `submit`, before the click.
   * Before the click the focus was on the last filled field, and a click moves it to the button,
   * so the focus on the e-mail field can come only from the browser.
   */
  @step('Check that the browser stopped the form at the e-mail field, and the page shows no error of its own', WHOLE_FORM)
  async expectBrowserRejectedEmail(): Promise<void> {
    const form = this.contactUs.form;
    const email = form.email.input;
    await expect
      .poll(() => email.invalidEventCount(), 'At the click on "Submit" the browser must refuse the e-mail value exactly once')
      .toBe(1);
    await expect(email.locator, 'The browser must move the focus to the e-mail field').toBeFocused();
    const validity = await email.validity();
    expect(validity, 'The browser must see a wrong format in the e-mail field').toMatchObject({ valid: false, typeMismatch: true });
    expect(validity.message, 'The browser must have a message for the visitor').not.toBe('');
    for (const field of CONTACT_FIELDS) {
      await expect(form.field(field).error.locator, `The field "${CONTACT_FIELD_NAMES[field]}" must show no error of the page`).toBeHidden();
    }
    await expect(form.visibleErrorTexts.locator, 'The page must show no error text of its own anywhere in the form').toHaveCount(0);
  }

  @step('Check that the form was not sent: it still shows the typed values, and the page sent nothing', WHOLE_FORM)
  async expectNotSent(request: ContactRequest): Promise<void> {
    const form = this.contactUs.form;
    expect(this.contactUs.address(), 'The visitor must stay on the Contact Us page').toBe(this.contactUs.path);
    await expect(form.firstName.input.locator, 'The field "First Name" must keep its value').toHaveValue(request.firstName);
    await expect(form.lastName.input.locator, 'The field "Last Name" must keep its value').toHaveValue(request.lastName);
    await expect(form.email.input.locator, 'The field "E-mail Address" must keep its value').toHaveValue(request.email);
    await expect(form.company.input.locator, 'The field "Company/School Name" must keep its value').toHaveValue(request.company);
    await expect(form.phone.input.locator, 'The field "Phone Number" must keep its value').toHaveValue(request.phone);
    await expect(form.message.input.locator, 'The field "Your Message" must keep its value').toHaveValue(request.message);
    await expect
      .poll(() => form.topic.input.selectedLabel(), 'The list "Topic" must keep its choice')
      .toBe(request.topic === '' ? form.topicPlaceholder : request.topic);
    expect(this.network.sendAttempts(), 'After the click on "Submit" the page must not try to send anything, to any address').toEqual([]);
  }
}
