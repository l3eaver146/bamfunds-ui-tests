import type { Page } from '@playwright/test';
import { BasePage, Button, type ActionLog } from '@framework';
import { CleanBlock } from '../components/clean-block';

/**
 * Clean canary: a page object.
 * It takes the types of Playwright, creates its controls and components, and checks nothing.
 */
export class CleanPage extends BasePage {
  readonly submit: Button;
  readonly block: CleanBlock;

  constructor(page: Page, log: ActionLog) {
    super(page, log);
    this.submit = new Button(page.getByRole('button', { name: 'Submit' }), 'button "Submit"', log);
    this.block = new CleanBlock(page.getByRole('region', { name: 'News' }), log);
  }
}
