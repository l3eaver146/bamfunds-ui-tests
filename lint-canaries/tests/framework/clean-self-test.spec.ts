import { faker } from '@faker-js/faker';
import { expect } from '@playwright/test';
import { test } from '@framework';
import { CleanControl } from '../../src/framework/clean-control';
import { showButton } from './clean-helper';

/**
 * Clean canary: a self-test of the framework.
 * It tests one class without the layers above it. So it may take the page, create objects by hand,
 * import a file from inside the framework, call `expect` and fake the network.
 */
test('a self-test builds its own page and its own objects', async ({ page, context }) => {
  const name = faker.lorem.word();
  await page.route('**/*', (route) => route.fulfill({ body: 'offline' }));
  await showButton(page, name);

  const control = new CleanControl(page.getByRole('button', { name }), context);
  await control.click();

  await expect(control.locator).toBeVisible();
});
