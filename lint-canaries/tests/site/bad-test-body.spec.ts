// A test file does not use Playwright directly.
import { expect } from '@playwright/test'; // expect-lint: no-restricted-imports
import { scenario } from '@framework';
import { test } from '../../src/site/fixtures';
import { CLEAN_CARD } from './clean-cases';

const body = scenario(CLEAN_CARD);

test(body.title, body.details, async ({ clean, visitorName }) => {
  // A step is a method of a step class, not a block in a test.
  await test.step('Click by hand', async () => { // expect-lint: no-restricted-syntax
    await clean.submit();
  });

  // The `report` field of a step class is public only for the @step decorator.
  await clean.report.step('Step through the report', () => clean.submit()); // expect-lint: no-restricted-syntax

  // Objects come from fixtures.
  const today = new Date(); // expect-lint: no-restricted-syntax

  // A check is a step with a clear name. Every form of `expect` is a mistake here.
  expect(visitorName).not.toBe('nobody'); // expect-lint: no-restricted-syntax
  expect.soft(today.getFullYear()).toBeGreaterThan(2000); // expect-lint: no-restricted-syntax
  await expect.poll(() => visitorName.length).toBeGreaterThan(0); // expect-lint: no-restricted-syntax
  test.expect(visitorName).not.toBe(''); // expect-lint: no-restricted-syntax

  // A caught error hides a failed step: the test stays green.
  try { // expect-lint: no-restricted-syntax
    await clean.submit();
  } catch {
    await clean.submit();
  }
  await clean.submit().catch(() => undefined); // expect-lint: no-restricted-syntax
  // The same without the word `catch`. One line for one way to drop the error of a promise.
  await clean.submit().then(undefined, () => undefined); // expect-lint: no-restricted-syntax
  await Promise.allSettled([clean.submit()]); // expect-lint: no-restricted-syntax
  await Promise.any([clean.submit()]); // expect-lint: no-restricted-syntax
  await Promise.race([clean.submit()]); // expect-lint: no-restricted-syntax
});

const noCheck = scenario({ ...CLEAN_CARD, id: 'CN-02', title: 'A canary test that only acts' });

// A test that only acts proves nothing. The rule counts a step with the name expect<Something> as a check,
// and this test calls no such step.
test(noCheck.title, noCheck.details, async ({ clean }) => { // expect-lint: playwright/expect-expect
  await clean.submit();
});

// A spec registers every case of its list on every run. Around the test callback no rule of the plugin sees a branch,
// so the list of the config closes each way to make fewer tests run. One line for one way.
const cards = [CLEAN_CARD, { ...CLEAN_CARD, id: 'CN-03', title: 'A canary test of a list' }];

for (const card of cards.filter((item) => item.suite === 'smoke')) { // expect-lint: no-restricted-syntax
  if (card.severity === 'low') { // expect-lint: no-restricted-syntax
    continue; // expect-lint: no-restricted-syntax
  }
  switch (card.suite) { // expect-lint: no-restricted-syntax
    default:
      break; // expect-lint: no-restricted-syntax
  }
  const listed = scenario(card.severity === 'high' ? card : CLEAN_CARD); // expect-lint: no-restricted-syntax
  card.owner === '' && test.describe(listed.title, () => undefined); // expect-lint: no-restricted-syntax, @typescript-eslint/no-unused-expressions

  test(listed.title, listed.details, async ({ clean, visitorName }) => {
    await clean.expectTitle(visitorName);
  });
}

const rest = cards.slice(1); // expect-lint: no-restricted-syntax
while (rest.length > 0) { // expect-lint: no-restricted-syntax
  rest.pop();
}
do { // expect-lint: no-restricted-syntax
  rest.pop();
} while (rest.length > 0);

// Marks that change what a red test means. One line for one mark.
const marked = scenario({ ...CLEAN_CARD, id: 'CN-04', title: 'A canary test that is allowed to fail' });

test.describe.configure({ retries: 2 }); // expect-lint: no-restricted-syntax
test.slow(); // expect-lint: no-restricted-syntax
test.setTimeout(120_000); // expect-lint: no-restricted-syntax

test.fail(marked.title, marked.details, async ({ clean, visitorName }) => { // expect-lint: no-restricted-syntax
  await clean.expectTitle(visitorName);
});

// The same marks on the second parameter of a test callback.
test(marked.title, marked.details, async ({ clean, visitorName }, testInfo) => {
  testInfo.fail(); // expect-lint: no-restricted-syntax
  testInfo.slow(); // expect-lint: no-restricted-syntax
  testInfo.setTimeout(120_000); // expect-lint: no-restricted-syntax
  await clean.expectTitle(visitorName);
});
