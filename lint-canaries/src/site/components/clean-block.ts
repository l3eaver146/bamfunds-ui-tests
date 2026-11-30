import type { Locator } from '@playwright/test';
import { TextBlock, type ActionLog } from '@framework';

/**
 * Clean canary: a component of a page.
 * `locator('..')` is the one raw locator that the config allows: the parent of an element.
 */
export class CleanBlock {
  readonly title: TextBlock;
  readonly frame: TextBlock;

  constructor(root: Locator, log: ActionLog) {
    this.title = new TextBlock(root.getByRole('heading'), 'title of the block', log);
    this.frame = new TextBlock(this.title.locator.locator('..'), 'frame around the title', log);
  }
}
