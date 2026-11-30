import { scenario } from '@framework';
import { test } from '../../src/site/fixtures';
import { CLEAN_CARD } from './clean-cases';

const lowLevel = scenario(CLEAN_CARD);

// A test must not ask for the browser, the report, the log, the raw data access or a page object.
// One line for one forbidden name. The last name stands for every fixture whose name ends in `Page`.
test(lowLevel.title, lowLevel.details, async ({
  page, // expect-lint: no-restricted-syntax
  context, // expect-lint: no-restricted-syntax
  browser, // expect-lint: no-restricted-syntax
  request, // expect-lint: no-restricted-syntax
  report, // expect-lint: no-restricted-syntax
  testLog, // expect-lint: no-restricted-syntax
  sql, // expect-lint: no-restricted-syntax
  writeGuard, // expect-lint: no-restricted-syntax
  cleanPage, // expect-lint: no-restricted-syntax
  clean,
}) => {
  // The list only keeps `no-unused-vars` silent about the fixtures.
  const forbidden = [page, context, browser, request, report, testLog, sql, writeGuard];

  // With a page object in its hands a test can reach a locator.
  await clean.expectTitle(await cleanPage.submit.locator.innerText()); // expect-lint: no-restricted-syntax

  await clean.expectTitle(String(forbidden.length));
});
