import { faker } from '@faker-js/faker';
import { expect, test } from '@playwright/test';

/**
 * Clean canary: an offline test of the test data.
 * It is not a test of the site, so the rules of tests/site must not reach it:
 * it takes `test` and `expect` from Playwright, uses Faker and creates objects.
 */
test('a test of the test data works with plain objects', () => {
  const words = new Set([faker.lorem.word()]);

  expect(words.size, 'One word makes a set of one').toBe(1);
});
