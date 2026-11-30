// A data file of the tests is under the same import rules as a spec:
// no Playwright, only the scenario card from the framework, no pages, no components, no files inside the framework.
import type { Page } from '@playwright/test'; // expect-lint: no-restricted-imports
import type { Button, ScenarioCard } from '@framework'; // expect-lint: no-restricted-imports
import '@site/pages/lint-canary'; // expect-lint: no-restricted-imports
import '@site/components/lint-canary'; // expect-lint: no-restricted-imports
import '../../src/site/pages/clean-page'; // expect-lint: no-restricted-imports
import '../../src/site/components/clean-block'; // expect-lint: no-restricted-imports
import '../../src/framework/clean-control'; // expect-lint: no-restricted-imports

export interface WrongCase {
  readonly card: ScenarioCard;
  readonly page: Page;
  readonly button: Button;
}
