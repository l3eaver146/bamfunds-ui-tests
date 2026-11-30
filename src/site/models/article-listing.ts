import type { ArticleSummary } from './article-summary';

/**
 * The article cards of one page of the News & Insights list, as data.
 * A listing always has at least one article: a check of "the two pages have no article in common"
 * would pass on two empty lists.
 */
export class ArticleListing {
  private readonly articles: readonly [ArticleSummary, ...ArticleSummary[]];

  constructor(articles: readonly ArticleSummary[]) {
    const [first, ...others] = articles;
    if (first === undefined) {
      throw new Error('A list of articles must have at least one article, but the page gave none');
    }
    this.articles = [first, ...others];
  }

  /** The first article of the page. */
  first(): ArticleSummary {
    return this.articles[0];
  }

  /** The addresses of the articles, in the order of the page. An address names an article: two cards never share one. */
  paths(): readonly string[] {
    return this.articles.map((article) => article.path);
  }
}
