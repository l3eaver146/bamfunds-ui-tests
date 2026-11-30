import { expect } from '@playwright/test';
import { WRITE_ORIGIN } from '../support/fake-server';
import { test } from '../support/offline-test';
import { PageScript } from '../support/page-script';
import { errorMessages } from '../support/test-errors';

/** The only error that the test of this file may end with: one stopped request, and its address has no query. */
const GUARD_ERROR = `Error: The page tried to change data on the server. Stopped requests: POST ${WRITE_ORIGIN}/save`;

/**
 * The guard fails a test when its fixture closes, and that is after the body of the test.
 * So the body cannot check the failure.
 *
 * `afterAll` can. Playwright runs it after the fixtures of the last test of the group are closed,
 * and gives it the `testInfo` of that test. This is why the group has exactly one test.
 *
 * `test.fail()` on the test would be too kind: it accepts any failure. The hook accepts exactly one error.
 * Only when the error is the right one, the hook makes "failed" the expected result of the test.
 * With any other error, or with no error, the test stays unexpected and the run is red.
 */
test.describe('The writeGuard fixture, after the test is over', () => {
  /** `testInfo.fail()` is the same as `test.fail()` inside a test: from now on "failed" is the result that Playwright expects. */
  test.afterAll(({}, testInfo) => {
    expect(errorMessages(testInfo)).toEqual([GUARD_ERROR]);

    testInfo.fail();
  });

  // The list of the terminal shows this test as failed (✘), and the totals count it as passed: the failure is the wanted result.
  test('fails a test whose page tried to change data, although every check of the test passed', async ({ page }) => {
    const result = await new PageScript(page).send('POST', `${WRITE_ORIGIN}/save?comment=hello`);

    expect(result).toBe('failed');
  });
});
