// A page object does not assert, and it knows nothing about step classes, tests or files inside the framework.
import { expect, type Locator, type Page } from '@playwright/test'; // expect-lint: no-restricted-imports
// The other package names of Playwright give the same `expect` and the same types, so they are closed here.
import 'playwright/test'; // expect-lint: no-restricted-imports
import 'playwright-core'; // expect-lint: no-restricted-imports
import '@site/steps/lint-canary'; // expect-lint: no-restricted-imports
import '../steps/clean-steps'; // expect-lint: no-restricted-imports
import '../../../tests/site/clean-cases'; // expect-lint: no-restricted-imports
import '../../framework/clean-control'; // expect-lint: no-restricted-imports

export class BadPage {
  constructor(private readonly page: Page) {}

  // The mistake is the import of `expect` above. The call itself gets no message.
  async assertTitle(): Promise<void> {
    await expect(this.page).toHaveTitle('Canary');
  }

  // The rules of the Playwright plugin work in src/ too, not only in tests.
  async waitALittle(): Promise<void> {
    await this.page.waitForTimeout(1000); // expect-lint: playwright/no-wait-for-timeout
  }

  card(): Locator {
    return this.page.locator('.card'); // expect-lint: playwright/no-raw-locators
  }
}
