import type { Page } from '@playwright/test';
import { TextBlock, type ActionLog } from '@framework';
import { ContactForm } from '@site/components/contact-form';
import { SitePage } from './site-page';

/** The Contact Us page with the "Get in touch" form. */
export class ContactUsPage extends SitePage {
  readonly path = '/contact-us';
  readonly heading: TextBlock;
  /** The form has no role and no label, and it is the only form in the main part of the page. So its root is the main part. */
  readonly form: ContactForm;

  constructor(page: Page, log: ActionLog) {
    super(page, log);
    this.heading = new TextBlock(this.main.getByRole('heading', { name: 'Get in touch', exact: true }), 'heading "Get in touch"', log);
    this.form = new ContactForm(this.main, log);
  }
}
