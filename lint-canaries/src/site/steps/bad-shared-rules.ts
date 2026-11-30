// The folder of step classes has its own list of forbidden syntax.
// So it repeats the rules for every TypeScript file and the network rules. One line for one rule.
// The types of the browser are a mistake here too: one message for one name.
import type { Page, Route } from '@playwright/test'; // expect-lint: no-restricted-imports, no-restricted-imports

enum Speed { // expect-lint: no-restricted-syntax
  Fast = 'fast',
}

let calls = 0; // expect-lint: no-restricted-syntax

export class CallCounter {
  static total = 0; // expect-lint: no-restricted-syntax

  static { // expect-lint: no-restricted-syntax
    CallCounter.total = 1;
  }

  // The keyword `public` on a constructor parameter.
  constructor(public label: string) {} // expect-lint: no-restricted-syntax

  readonly speed = Speed.Fast;
}

export function countCall(): number {
  calls += 1;
  return calls;
}

export async function loadLater(): Promise<unknown> {
  return import('node:os'); // expect-lint: no-restricted-syntax
}

export async function changeNetwork(page: Page, route: Route): Promise<void> {
  await page.unrouteAll(); // expect-lint: no-restricted-syntax
  await route.continue(); // expect-lint: no-restricted-syntax
  await page.request.post('/canary'); // expect-lint: no-restricted-syntax
}

export default CallCounter; // expect-lint: no-restricted-syntax
