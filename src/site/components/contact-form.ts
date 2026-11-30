import type { Locator } from '@playwright/test';
import { Button, Dropdown, FormField, ItemList, TextBlock, TextInput, type ActionLog, type Control } from '@framework';
import { CONTACT_FIELD_NAMES, type ContactField, type ContactRequest, type TypedContactField } from '@site/data/contact-request';
import { KNOWN_ERROR_TEXTS } from '@site/data/error-texts';

/**
 * The "Get in touch" form of the Contact Us page.
 * The site marks a required field with a star at the end of its label, so the star is a part of the name of the field.
 */
export class ContactForm {
  readonly firstName: FormField<TextInput>;
  readonly lastName: FormField<TextInput>;
  readonly email: FormField<TextInput>;
  readonly company: FormField<TextInput>;
  readonly phone: FormField<TextInput>;
  readonly topic: FormField<Dropdown>;
  readonly message: FormField<TextInput>;
  readonly submit: Button;
  /**
   * Every known error text that is visible anywhere in the form, under any field.
   * A step class checks its count: so "no error under the other fields" does not depend on the locator of one field.
   */
  readonly visibleErrorTexts: ItemList<TextBlock>;

  /** What the Topic list shows when no topic is chosen. */
  readonly topicPlaceholder = 'Please select a topic';

  constructor(
    private readonly root: Locator,
    private readonly log: ActionLog,
  ) {
    this.firstName = this.typedField('firstName', 'First Name*');
    this.lastName = this.typedField('lastName', 'Last Name*');
    this.email = this.typedField('email', 'E-mail Address*');
    this.company = this.typedField('company', 'Company/School Name');
    this.phone = this.typedField('phone', 'Phone Number');
    this.message = this.typedField('message', 'Your Message*');

    const topicName = `list "${CONTACT_FIELD_NAMES.topic}"`;
    const topic = root.getByRole('combobox', { name: 'Topic', exact: true });
    this.topic = new FormField(new Dropdown(topic, topicName, log), this.errorUnder(topic, topicName));
    this.submit = new Button(root.getByRole('button', { name: 'Submit', exact: true }), 'button "Submit"', log);
    this.visibleErrorTexts = new ItemList(
      this.knownErrorTexts().filter({ visible: true }),
      (text) => new TextBlock(text, 'error text of the form', log),
    );
  }

  /** The field of the form for a property of `ContactRequest`. */
  field(name: ContactField): FormField<Control> {
    return this[name];
  }

  /** The input of a field where a visitor types. */
  input(name: TypedContactField): TextInput {
    return this[name].input;
  }

  /**
   * Fills the form from top to bottom, as a visitor does.
   * An empty value means "the visitor left the field empty": the field is not touched.
   */
  async fill(request: ContactRequest): Promise<void> {
    await this.type('firstName', request);
    await this.type('lastName', request);
    await this.type('email', request);
    await this.type('company', request);
    await this.type('phone', request);
    if (request.topic !== '') {
      await this.topic.input.select(request.topic);
    }
    await this.type('message', request);
  }

  private async type(name: TypedContactField, request: ContactRequest): Promise<void> {
    if (request[name] !== '') {
      await this.input(name).fill(request[name]);
    }
  }

  /** Every element of the form with one of the known error texts. `toHaveCount` counts hidden elements too, so the caller filters. */
  private knownErrorTexts(): Locator {
    let texts = this.root.getByText(KNOWN_ERROR_TEXTS[0], { exact: true });
    for (const text of KNOWN_ERROR_TEXTS.slice(1)) {
      texts = texts.or(this.root.getByText(text, { exact: true }));
    }
    return texts;
  }

  private typedField(name: TypedContactField, label: string): FormField<TextInput> {
    const controlName = `field "${CONTACT_FIELD_NAMES[name]}"`;
    const input = this.root.getByRole('textbox', { name: label, exact: true });
    return new FormField(new TextInput(input, controlName, this.log), this.errorUnder(input, controlName));
  }

  /**
   * The form shows the error of a field as a paragraph in the same block as the field.
   * The page does not connect the error with the field by an attribute, so it is found through the parent block.
   */
  private errorUnder(input: Locator, controlName: string): TextBlock {
    return new TextBlock(input.locator('..').getByRole('paragraph'), `error under the ${controlName}`, this.log);
  }
}
