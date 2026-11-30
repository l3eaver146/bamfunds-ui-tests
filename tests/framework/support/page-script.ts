import type { Page } from '@playwright/test';

/** What a script sees after it has sent a request: an answer of a server, or a network error. */
export type SendResult = 'answered' | 'failed';

/**
 * Sends requests in the way the scripts of a site do it: the request starts inside the browser.
 * A request that a test sends from Node.js would not pass the routes of the page, so it would prove nothing.
 */
export class PageScript {
  constructor(private readonly page: Page) {}

  /** Sends a request with `fetch` and tells what the script saw. */
  send(method: string, url: string): Promise<SendResult> {
    return this.page.evaluate(
      ([requestMethod, requestUrl]) =>
        fetch(requestUrl, { method: requestMethod }).then(
          (): SendResult => 'answered',
          (): SendResult => 'failed',
        ),
      [method, url] as const,
    );
  }

  /**
   * Sends a beacon, the way analytics scripts report a visit.
   * The browser only puts a beacon into a queue, so the script never learns what happened to it.
   */
  async sendBeacon(url: string): Promise<void> {
    await this.page.evaluate((beaconUrl) => navigator.sendBeacon(beaconUrl, 'the page was read'), url);
  }

  /** `true` while the browser thinks that it has a network. */
  isOnline(): Promise<boolean> {
    return this.page.evaluate(() => navigator.onLine);
  }
}
