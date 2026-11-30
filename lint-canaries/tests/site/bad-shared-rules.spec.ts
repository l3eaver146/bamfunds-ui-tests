import { scenario } from '@framework';
import { test } from '../../src/site/fixtures';
import { CLEAN_CARD } from './clean-cases';

// A spec has its own list of forbidden syntax.
// So it repeats the rules for every TypeScript file and the network rules. One line for one rule.
enum Speed { // expect-lint: no-restricted-syntax
  Fast = 'fast',
}

let runs = 0; // expect-lint: no-restricted-syntax

class RunCounter {
  static total = 0; // expect-lint: no-restricted-syntax

  static { // expect-lint: no-restricted-syntax
    RunCounter.total = 1;
  }

  // The keyword `public` on a constructor parameter.
  constructor(public label: string) {} // expect-lint: no-restricted-syntax

  readonly speed = Speed.Fast;
}

export default RunCounter; // expect-lint: no-restricted-syntax

const shared = scenario(CLEAN_CARD);

test(shared.title, shared.details, async ({
  page, // expect-lint: no-restricted-syntax
  request, // expect-lint: no-restricted-syntax
  clean,
}) => {
  runs += 1;
  await import('./clean-cases'); // expect-lint: no-restricted-syntax

  // Network code lives in the framework. The second line breaks two rules: it adds a route and it answers a request.
  await page.unrouteAll(); // expect-lint: no-restricted-syntax
  await page.route('**/*', (route) => route.continue()); // expect-lint: no-restricted-syntax, no-restricted-syntax
  await request.post('/canary'); // expect-lint: no-restricted-syntax

  await clean.expectTitle(String(runs));
});
