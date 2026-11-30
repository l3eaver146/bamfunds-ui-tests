import type { Locator } from '@playwright/test';
import { Button, type ActionLog } from '@framework';

/** The page numbers under the list of articles. */
export class NewsPager {
  constructor(
    private readonly root: Locator,
    private readonly log: ActionLog,
  ) {}

  /**
   * The number of a page.
   * The numbers are plain text without a role or a label, so a number is found by its text.
   * An article card never has a title that is only a number.
   */
  page(pageNumber: number): Button {
    return new Button(this.root.getByText(String(pageNumber), { exact: true }), `page ${String(pageNumber)} of the pager`, this.log);
  }
}
