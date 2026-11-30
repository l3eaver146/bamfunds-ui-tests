import type { Locator } from '@playwright/test';
import { Link, TextBlock, type ActionLog } from '@framework';
import type { ArticleSummary } from '@site/models/article-summary';

/** A card of one article on the News & Insights page. The whole card is a link to the article. */
export class ArticleCard {
  readonly link: Link;
  readonly title: TextBlock;

  constructor(root: Locator, name: string, log: ActionLog) {
    this.link = new Link(root, name, log);
    this.title = new TextBlock(root.getByRole('paragraph'), `title of the ${name}`, log);
  }

  /** Reads what the card shows. */
  async summary(): Promise<ArticleSummary> {
    return { title: await this.title.text(), path: await this.link.href() };
  }
}
