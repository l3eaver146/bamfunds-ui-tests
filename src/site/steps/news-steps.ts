import { expect } from '@playwright/test';
import { step, type StepHost, type StepRunner } from '@framework';
import type { ArticleListing } from '@site/models/article-listing';
import type { ArticleSummary } from '@site/models/article-summary';
import type { ArticlePage } from '@site/pages/article-page';
import type { NewsPage } from '@site/pages/news-page';

/** What a visitor does and sees in the News & Insights list and in an article. */
export class NewsSteps implements StepHost {
  constructor(
    readonly report: StepRunner,
    private readonly newsPage: NewsPage,
    private readonly article: ArticlePage,
  ) {}

  @step('Read the article cards of the list')
  async readArticles(): Promise<ArticleListing> {
    await expect(this.newsPage.articles.first().link.locator, 'The list must show at least one article card').toBeVisible();
    return await this.newsPage.listing();
  }

  /**
   * The list changes without a page load. A new first card is the sign that the new page of the list is drawn.
   * The address of the new page is checked by `expectAddressOfPage`.
   */
  @step((pageNumber: number) => `Click the page number ${String(pageNumber)} under the list`)
  async goToPage(pageNumber: number): Promise<void> {
    const firstCard = this.newsPage.articles.first().link;
    const firstCardBefore = await firstCard.href();
    const number = this.newsPage.pager.page(pageNumber);
    await number.scrollIntoView();
    await number.click();
    await expect(firstCard.locator, 'The list must show other articles after the click').not.toHaveAttribute('href', firstCardBefore);
  }

  @step((pageNumber: number) => `Check that the address is the address of page ${String(pageNumber)} of the list`)
  async expectAddressOfPage(pageNumber: number): Promise<void> {
    await expect.poll(() => this.newsPage.address(), 'The address must have the number of the page').toBe(this.newsPage.pathOfPage(pageNumber));
  }

  @step('Check that the two pages of the list have no article in common')
  async expectNoSharedArticles(firstPage: ArticleListing, secondPage: ArticleListing): Promise<void> {
    const shared = secondPage.paths().filter((path) => firstPage.paths().includes(path));
    expect(shared, 'An article of one page must not be on the other page').toEqual([]);
  }

  /** The step ends when the browser is at the address of the card. What the article must show is checked by `expectArticleOf`. */
  @step((listing: ArticleListing) => `Click the first card of the list: "${listing.first().title}"`)
  async openFirstArticle(listing: ArticleListing): Promise<void> {
    await this.newsPage.articles.first().link.click();
    await expect.poll(() => this.article.address(), 'The card must lead to the address written in its link').toBe(listing.first().path);
  }

  /**
   * The card and the article are two views of one record.
   * So the expected address and title come from the card that was read in the list.
   */
  @step((card: ArticleSummary) => `Check that the page is the article "${card.title}"`)
  async expectArticleOf(card: ArticleSummary): Promise<void> {
    await expect.poll(() => this.article.address(), 'The address must be the address from the card of this article').toBe(card.path);
    await expect(this.article.heading.locator, 'The article must have the title that its card shows').toHaveText(card.title);
    await expect.poll(() => this.article.title(), 'The title of the browser tab must have the title of the article').toContain(card.title);
  }

  @step('Go back in the browser')
  async goBack(): Promise<void> {
    await this.article.goBack();
  }

  @step(
    (pageNumber: number, shownBefore: ArticleListing) =>
      `Check that the list is on page ${String(pageNumber)} again, with "${shownBefore.first().title}" as its first article`,
  )
  async expectListOnPage(pageNumber: number, shownBefore: ArticleListing): Promise<void> {
    await expect.poll(() => this.newsPage.address(), 'The address must have the number of the page again').toBe(this.newsPage.pathOfPage(pageNumber));
    await expect(this.newsPage.articles.first().link.locator, 'The list must show the same first article as before').toHaveAttribute(
      'href',
      shownBefore.first().path,
    );
  }
}
