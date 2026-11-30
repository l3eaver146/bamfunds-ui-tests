import type { Page } from '@playwright/test';
import type { ActionLog } from '../reporting/report';

/**
 * The parent of every page object.
 * It keeps the Playwright page for its children and gives the things that every web page has.
 */
export abstract class BasePage {
  constructor(
    protected readonly page: Page,
    protected readonly log: ActionLog,
  ) {}

  /** The address that the browser shows now, without the site: the path and the query, for example `/news?page=2`. */
  address(): string {
    const url = new URL(this.page.url());
    return url.pathname + url.search;
  }

  /** The title of the browser tab. */
  title(): Promise<string> {
    return this.page.title();
  }

  /** Does the same as the Back button of the browser. */
  async goBack(): Promise<void> {
    this.log.action('Go back in the browser history');
    await this.page.goBack();
  }

  /** Opens an address of the site under test. A child class gives the path of its own page. */
  protected async openAt(path: string): Promise<void> {
    this.log.action(`Open the address ${path}`);
    await this.page.goto(path);
  }
}
