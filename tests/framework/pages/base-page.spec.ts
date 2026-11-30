import { expect } from '@playwright/test';
import { BasePage } from '@framework';
import { ActionRecorder } from '../support/action-recorder';
import { PAGE_ORIGIN } from '../support/fake-server';
import { test } from '../support/offline-test';

/**
 * The smallest page object. `openAt` of the parent is protected, so only a child class can call it.
 * This child takes the address from the test and hands it on, so one class can open every page of the fake site.
 */
class NewsPage extends BasePage {
  async open(address: string): Promise<void> {
    await this.openAt(address);
  }
}

// `openAt` gets a path, and Playwright adds the address of the site to it. Here the site is the fake server.
test.use({ baseURL: PAGE_ORIGIN });

test.describe('BasePage', () => {
  test.beforeEach(({ server }) => {
    server.addPage('/news', '<title>News of the company</title><h1>News</h1>');
    server.addPage('/team', '<title>Our team</title><h1>Team</h1>');
  });

  test('a child page opens its address on the site under test and writes the action to the log', async ({ page }) => {
    const log = new ActionRecorder();

    await new NewsPage(page, log).open('/news?page=2');

    await expect(page).toHaveURL(`${PAGE_ORIGIN}/news?page=2`);
    expect(log.messages()).toEqual(['Open the address /news?page=2']);
  });

  test('address gives the path and the query, without the site and without the part after "#"', async ({ page }) => {
    const news = new NewsPage(page, new ActionRecorder());

    await news.open('/news?page=2#latest');

    expect(news.address()).toBe('/news?page=2');
  });

  test('address gives only the path when the address has no query', async ({ page }) => {
    const news = new NewsPage(page, new ActionRecorder());

    await news.open('/team');

    expect(news.address()).toBe('/team');
  });

  test('title gives the title of the browser tab', async ({ page }) => {
    const news = new NewsPage(page, new ActionRecorder());

    await news.open('/news');

    expect(await news.title()).toBe('News of the company');
  });

  test('goBack returns to the page that was open before, and writes the action to the log', async ({ page }) => {
    const log = new ActionRecorder();
    const news = new NewsPage(page, log);
    await news.open('/news?page=2');
    await news.open('/team');

    await news.goBack();

    await expect(page).toHaveURL(`${PAGE_ORIGIN}/news?page=2`);
    expect(news.address()).toBe('/news?page=2');
    expect(log.messages().at(-1)).toBe('Go back in the browser history');
  });
});
