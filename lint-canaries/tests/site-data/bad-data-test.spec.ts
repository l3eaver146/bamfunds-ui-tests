// The folder tests/site-data has no rule block of its own. It gets the default lists of eslint.config.mjs:
// the rules for every TypeScript file, the network rules, and no import of a file inside the framework.
import { expect, test } from '@playwright/test';
import '../../src/framework/clean-control'; // expect-lint: no-restricted-imports

enum Kind { // expect-lint: no-restricted-syntax
  Valid = 'valid',
}

test('a test of the test data stays away from the network', async ({ page }) => {
  await page.unrouteAll(); // expect-lint: no-restricted-syntax
  await expect(page).toHaveTitle(Kind.Valid);
});
