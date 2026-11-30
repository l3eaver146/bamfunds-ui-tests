import type { Page } from '@playwright/test';
import { TextBlock, type ActionLog } from '@framework';
import { SitePage } from './site-page';

/** The page of one article. */
export class ArticlePage extends SitePage {
  /**
   * The title of the article: the first heading of the main part.
   * The text of an article has headings of its own, and their number changes from article to article.
   * So the title is found by its place: `.first()` is the definition here, it does not hide a second match.
   */
  readonly heading: TextBlock;

  constructor(page: Page, log: ActionLog) {
    super(page, log);
    this.heading = new TextBlock(this.main.getByRole('heading').first(), 'title of the article', log);
  }
}
