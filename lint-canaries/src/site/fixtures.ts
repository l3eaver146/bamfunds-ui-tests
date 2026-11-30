import { faker } from '@faker-js/faker';
import { StubSqlClient, test as frameworkTest, type SqlClient } from '@framework';
import { CleanPage } from './pages/clean-page';
import { CleanSteps } from './steps/clean-steps';

/** The objects that a canary test can ask for. */
interface CanaryFixtures {
  cleanPage: CleanPage;
  clean: CleanSteps;
  visitorName: string;
  sql: SqlClient;
}

/**
 * Clean canary: the fixtures of the site layer.
 * This is the one place of the site layer that takes the page, creates objects and uses Faker.
 * `async ({}, use)` is how Playwright wants a fixture without dependencies, so `no-empty-pattern` must stay silent.
 */
export const test = frameworkTest.extend<CanaryFixtures>({
  cleanPage: async ({ page, report }, use) => {
    await use(new CleanPage(page, report));
  },
  clean: async ({ report, cleanPage }, use) => {
    await use(new CleanSteps(report, cleanPage));
  },
  visitorName: async ({}, use) => {
    await use(faker.person.firstName());
  },
  sql: async ({}, use) => {
    await use(new StubSqlClient([]));
  },
});
