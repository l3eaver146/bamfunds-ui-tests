import type { Page } from '@playwright/test';
import { ItemList, TextBlock, type ActionLog } from '@framework';
import { ArticleCard } from '@site/components/article-card';
import { NewsPager } from '@site/components/news-pager';
import { ArticleListing } from '@site/models/article-listing';
import type { ArticleSummary } from '@site/models/article-summary';
import { SitePage } from './site-page';

/** The News & Insights page: a list of article cards, split into numbered pages. */
export class NewsPage extends SitePage {
  readonly path = '/news-and-insights';
  readonly heading: TextBlock;
  /** An article card is a link with a picture. The other links of the main part have no picture. */
  readonly articles: ItemList<ArticleCard>;
  readonly pager: NewsPager;

  constructor(page: Page, log: ActionLog) {
    super(page, log);
    this.heading = new TextBlock(this.main.getByRole('heading', { name: 'News & Insights', exact: true }), 'heading "News & Insights"', log);
    const cards = this.main.getByRole('link').filter({ has: page.getByRole('img', { name: 'Article Illustration', exact: true }) });
    this.articles = new ItemList(cards, (card, index) => new ArticleCard(card, `article card ${String(index + 1)}`, log));
    this.pager = new NewsPager(this.main, log);
  }

  /** The article cards that the list shows at this moment, as data. */
  async listing(): Promise<ArticleListing> {
    const articles: ArticleSummary[] = [];
    for (const card of await this.articles.all()) {
      articles.push(await card.summary());
    }
    return new ArticleListing(articles);
  }

  /** The address of the list when it shows the page with the given number. */
  pathOfPage(pageNumber: number): string {
    return `${this.path}?page=${String(pageNumber)}`;
  }
}
