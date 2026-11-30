import type { BrowserContext, Request, Route } from '@playwright/test';

/**
 * The addresses of the made-up sites of the self-tests.
 * `.invalid` is a reserved name: no real server can ever have it, so a mistake in a test cannot reach anybody.
 */
export const PAGE_ORIGIN = 'https://page.invalid';
export const WRITE_ORIGIN = 'https://blocked.invalid';

/** What every site except the page site answers. A script that gets this text was not stopped by anything. */
const ACCEPTED_ANSWER = 'saved';

/**
 * Lets a script of any site read the answer (CORS).
 * Without it the browser hides the answer of another site from the script, and a request that
 * reached the server would look to the script exactly like a request that a guard stopped.
 */
const READABLE_FROM_ANY_SITE = { 'access-control-allow-origin': '*' };

/**
 * Stands in the place of the network in the self-tests, so no request leaves the machine.
 *
 * The page site gives out the pages that a test added. Any other request to it is aborted, like a missing file.
 * Every other site says "saved" to every request: a server like this accepts everything,
 * so only a guard in front of it can keep a request away. The server also remembers the requests that reached it.
 */
export class FakeServer {
  private readonly pages = new Map<string, string>();
  private readonly received: string[] = [];

  /** Takes the place of the network for every page of the browser context. */
  async listenOn(context: BrowserContext): Promise<void> {
    await context.route('**/*', (route, request) => this.answer(route, request));
  }

  /** Adds a page of the made-up site. `path` is the path of its address, for example `/news`. */
  addPage(path: string, html: string): void {
    this.pages.set(path, html);
  }

  /** The requests that reached the server, each as `METHOD address`. A request that a guard stopped is not here. */
  requests(): readonly string[] {
    return [...this.received];
  }

  /** The requests that reached the server for one site, for example `https://blocked.invalid`. */
  requestsTo(origin: string): readonly string[] {
    return this.received.filter((request) => request.includes(` ${origin}/`));
  }

  private async answer(route: Route, request: Request): Promise<void> {
    this.received.push(`${request.method()} ${request.url()}`);
    const url = new URL(request.url());
    if (url.origin !== PAGE_ORIGIN) {
      await route.fulfill({ contentType: 'text/plain', headers: READABLE_FROM_ANY_SITE, body: ACCEPTED_ANSWER });
      return;
    }
    const html = this.pages.get(url.pathname);
    if (html === undefined) {
      await route.abort();
      return;
    }
    await route.fulfill({ contentType: 'text/html', body: html });
  }
}
