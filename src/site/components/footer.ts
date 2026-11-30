import type { Page } from '@playwright/test';
import { Link, type ActionLog } from '@framework';

/** The footer of the site. It is the same on every page. */
export class Footer {
  readonly contactUs: Link;

  constructor(page: Page, log: ActionLog) {
    const footer = page.getByRole('contentinfo', { name: 'Footer', exact: true });
    this.contactUs = new Link(footer.getByRole('link', { name: 'Contact Us', exact: true }), 'link "Contact Us" of the footer', log);
  }
}
