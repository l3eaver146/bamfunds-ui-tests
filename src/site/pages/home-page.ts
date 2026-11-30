import type { Page } from '@playwright/test';
import { TextBlock, type ActionLog } from '@framework';
import { SitePage } from './site-page';

/** The home page of the site. */
export class HomePage extends SitePage {
  readonly path = '/';
  /** The main heading. It shows that the page is drawn. */
  readonly heading: TextBlock;

  constructor(page: Page, log: ActionLog) {
    super(page, log);
    this.heading = new TextBlock(this.main.getByRole('heading', { level: 1 }), 'main heading of the home page', log);
  }

  async open(): Promise<void> {
    await this.openAt(this.path);
  }
}
