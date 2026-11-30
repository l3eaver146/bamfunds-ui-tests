import { scenario } from '@framework';
// A real test imports `test` from '@site/fixtures'. A canary takes the fixtures of the canaries.
import { test } from '../../src/site/fixtures';
import { CLEAN_CARD } from './clean-cases';

const cleanScenario = scenario(CLEAN_CARD);

/**
 * Clean canary: a test as the architecture wants it.
 * It asks only for a step class and data. Its check is a step with the name expect<Something>,
 * and the rule `expect-expect` must count this call as an assertion.
 */
test(cleanScenario.title, cleanScenario.details, async ({ clean, visitorName }) => {
  await clean.submit();
  await clean.expectTitle(visitorName);
});
