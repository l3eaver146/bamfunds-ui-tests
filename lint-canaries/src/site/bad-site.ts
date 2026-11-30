import type { APIRequestContext, BrowserContext, Page, Route } from '@playwright/test';
// The site layer takes the framework only from '@framework', and it never imports the tests.
import '../framework/clean-control'; // expect-lint: no-restricted-imports
import '../../tests/site/clean-cases'; // expect-lint: no-restricted-imports

// The rules for every TypeScript file also work in the site layer. One line for one rule.
enum Target { // expect-lint: no-restricted-syntax
  Page = 'page',
}

let visits = 0; // expect-lint: no-restricted-syntax

export class VisitCounter {
  static total = 0; // expect-lint: no-restricted-syntax

  static { // expect-lint: no-restricted-syntax
    VisitCounter.total = 1;
  }

  // The keyword `public` on a constructor parameter.
  constructor(public label: string) {} // expect-lint: no-restricted-syntax

  readonly target = Target.Page;
}

export function countVisit(): number {
  visits += 1;
  return visits;
}

export async function loadLater(): Promise<unknown> {
  return import('node:os'); // expect-lint: no-restricted-syntax
}

// Only the framework may answer a request.
async function answer(route: Route): Promise<void> {
  await route.continue(); // expect-lint: no-restricted-syntax
  await route.fulfill({ status: 200 }); // expect-lint: no-restricted-syntax
}

// Only the framework may change the routes or switch the network off. One line for one forbidden method.
export async function changeNetwork(page: Page, context: BrowserContext): Promise<void> {
  await page.route(Target.Page, answer); // expect-lint: no-restricted-syntax
  await page.unroute('**/*'); // expect-lint: no-restricted-syntax
  await page.unrouteAll(); // expect-lint: no-restricted-syntax
  await page.routeFromHAR('recorded.har'); // expect-lint: no-restricted-syntax
  await page.routeWebSocket('**/*', (socket) => socket.close()); // expect-lint: no-restricted-syntax
  await context.setOffline(false); // expect-lint: no-restricted-syntax
}

// A request from the code does not go through the browser, so the write guard cannot stop it.
// One line for one forbidden method, and one line for every way to get the object that sends requests.
export async function sendFromCode(page: Page, context: BrowserContext, request: APIRequestContext): Promise<void> {
  await page.request.post('/canary'); // expect-lint: no-restricted-syntax
  await page.request.put('/canary'); // expect-lint: no-restricted-syntax
  await page.request.patch('/canary'); // expect-lint: no-restricted-syntax
  await page.request.delete('/canary'); // expect-lint: no-restricted-syntax
  await page.request.fetch('/canary', { method: 'POST' }); // expect-lint: no-restricted-syntax
  await context.request.post('/canary'); // expect-lint: no-restricted-syntax
  await request.post('/canary'); // expect-lint: no-restricted-syntax
}

export default changeNetwork; // expect-lint: no-restricted-syntax
