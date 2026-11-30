import { expect, test } from '@playwright/test';
import { ArticleListing } from '@site/models/article-listing';

test.describe('ArticleListing', () => {
  /** With an empty listing the step "the two pages have no article in common" would be green and would check nothing. */
  test('refuses a list with no article', () => {
    expect(() => new ArticleListing([])).toThrow('A list of articles must have at least one article, but the page gave none');
  });

  test('gives the first article and the addresses in the order of the page', () => {
    const listing = new ArticleListing([
      { title: 'First article', path: '/news-and-insights/first' },
      { title: 'Second article', path: '/news-and-insights/second' },
    ]);

    expect(listing.first()).toEqual({ title: 'First article', path: '/news-and-insights/first' });
    expect(listing.paths()).toEqual(['/news-and-insights/first', '/news-and-insights/second']);
  });
});
