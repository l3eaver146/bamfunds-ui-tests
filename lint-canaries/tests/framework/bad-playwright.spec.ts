import { expect, test } from '@playwright/test';

// The rules for every TypeScript file also work in a self-test.
enum Speed { // expect-lint: no-restricted-syntax
  Fast = 'fast',
}

export default Speed; // expect-lint: no-restricted-syntax

// --- Waiting ---

test('waits in the wrong way', async ({ page }) => {
  await page.waitForTimeout(500); // expect-lint: playwright/no-wait-for-timeout
  await page.waitForSelector('button'); // expect-lint: playwright/no-wait-for-selector
  await page.waitForLoadState('networkidle'); // expect-lint: playwright/no-networkidle
  await page.getByRole('button').click({ force: true }); // expect-lint: playwright/no-force-option
  await page.pause(); // expect-lint: playwright/no-page-pause
  await expect(page).toHaveTitle(Speed.Fast);
});

// --- Locators ---

test('finds elements in the wrong way', async ({ page }) => {
  await expect(page.locator('.card')).toBeVisible(); // expect-lint: playwright/no-raw-locators
  await expect(page.locator('[role="button"]')).toBeVisible(); // expect-lint: playwright/no-raw-locators, playwright/prefer-native-locators
  const handle = await page.$('button'); // expect-lint: playwright/no-element-handle
  const text = await page.$eval('button', (button) => button.textContent); // expect-lint: playwright/no-eval
  expect(handle).not.toBeNull();
  expect(text).toBe('Submit');
});

// --- Assertions ---

test('checks in the wrong way', async ({ page }) => {
  const button = page.getByRole('button');
  expect(await button.isVisible()).toBe(true); // expect-lint: playwright/prefer-web-first-assertions
  expect(button).toBeVisible(); // expect-lint: playwright/missing-playwright-await, @typescript-eslint/no-floating-promises
  void expect(button).toBeEnabled(); // expect-lint: playwright/missing-playwright-await
  expect(button); // expect-lint: playwright/valid-expect
  if (await button.isEnabled()) { // expect-lint: playwright/no-conditional-in-test
    await expect(button).toHaveText('Submit'); // expect-lint: playwright/no-conditional-expect
  }
});

test('checks nothing', async ({ page }) => { // expect-lint: playwright/expect-expect
  await page.getByRole('button').click();
});

// --- Leftovers ---

test.only('runs alone', async ({ page }) => { // expect-lint: playwright/no-focused-test
  await expect(page).toHaveTitle('Canary');
});

test.skip('is switched off', async ({ page }) => { // expect-lint: playwright/no-skipped-test
  await expect(page).toHaveTitle('Canary');
});

test.fixme('waits for a fix', async ({ page }) => { // expect-lint: playwright/no-skipped-test
  await expect(page).toHaveTitle('Canary');
});

// test('is kept in a comment', async ({ page }) => {}); // expect-lint: playwright/no-commented-out-tests

// --- Titles ---

test('', async ({ page }) => { // expect-lint: playwright/valid-title
  await expect(page).toHaveTitle('Canary');
});

test(' has spaces around ', async ({ page }) => { // expect-lint: playwright/valid-title
  await expect(page).toHaveTitle('Canary');
});
