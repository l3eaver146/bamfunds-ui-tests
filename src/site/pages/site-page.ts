import type { Locator, Page } from '@playwright/test';
import { BasePage, type ActionLog } from '@framework';
import { Footer } from '@site/components/footer';
import { Header } from '@site/components/header';

/** The parent of every page of the site: each page has the same header and footer around its main part. */
export abstract class SitePage extends BasePage {
  readonly header: Header;
  readonly footer: Footer;
  /** The main part of the page, between the header and the footer. */
  protected readonly main: Locator;

  constructor(page: Page, log: ActionLog) {
    super(page, log);
    this.header = new Header(page, log);
    this.footer = new Footer(page, log);
    this.main = page.getByRole('main');
  }
}
