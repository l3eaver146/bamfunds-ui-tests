// The rules of page objects also cover components: no assertions, no step classes.
import { expect, type Locator } from '@playwright/test'; // expect-lint: no-restricted-imports
import '@site/steps/lint-canary'; // expect-lint: no-restricted-imports

export class BadBlock {
  constructor(private readonly root: Locator) {}

  async assertShown(): Promise<void> {
    await expect(this.root).toBeVisible();
  }
}
