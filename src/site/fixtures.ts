import { en, Faker } from '@faker-js/faker';
import { LoggingSqlClient, StubSqlClient, test as frameworkTest, type SqlClient } from '@framework';
import { ContactRequestBuilder } from '@site/data/contact-request-builder';
import { ContactRequestRepository } from '@site/data/contact-request-repository';
import { ContactRequestSeed } from '@site/data/contact-request-seed';
import { VisitorGenerator } from '@site/data/visitor-generator';
import { ArticlePage } from '@site/pages/article-page';
import { ContactUsPage } from '@site/pages/contact-us-page';
import { HomePage } from '@site/pages/home-page';
import { LeaderProfilePage } from '@site/pages/leader-profile-page';
import { LeadershipPage } from '@site/pages/leadership-page';
import { NewsPage } from '@site/pages/news-page';
import { ContactFormSteps } from '@site/steps/contact-form-steps';
import { LeaderProfileSteps } from '@site/steps/leader-profile-steps';
import { LeadershipSteps } from '@site/steps/leadership-steps';
import { NavigationSteps } from '@site/steps/navigation-steps';
import { NewsSteps } from '@site/steps/news-steps';

/** The objects of the site layer that a test can ask for by name. */
export interface SiteFixtures {
  // Pages. Step classes use them. A test does not.
  homePage: HomePage;
  leadershipPage: LeadershipPage;
  leaderProfilePage: LeaderProfilePage;
  contactUsPage: ContactUsPage;
  newsPage: NewsPage;
  articlePage: ArticlePage;

  // Steps. A test is a list of calls to these objects.
  navigation: NavigationSteps;
  leadership: LeadershipSteps;
  leaderProfile: LeaderProfileSteps;
  contactForm: ContactFormSteps;
  news: NewsSteps;

  // Test data.
  visitor: VisitorGenerator;
  /** A builder for the test's own change of a ready request. */
  contactRequestBuilder: ContactRequestBuilder;
  sql: SqlClient;
  contactRequests: ContactRequestRepository;
}

/**
 * The `test` function of the site tests.
 *
 * This is the only place that creates pages, step objects and data sources (the composition root).
 * A page builds its own controls and components.
 * Every object gets what it needs through its constructor, and every test gets its own objects.
 * `box: true` keeps the set-up of a fixture out of the list of steps in the report.
 */
export const test = frameworkTest.extend<SiteFixtures>({
  homePage: [async ({ page, report }, use) => use(new HomePage(page, report)), { box: true }],
  leadershipPage: [async ({ page, report }, use) => use(new LeadershipPage(page, report)), { box: true }],
  leaderProfilePage: [async ({ page, report }, use) => use(new LeaderProfilePage(page, report)), { box: true }],
  contactUsPage: [async ({ page, report }, use) => use(new ContactUsPage(page, report)), { box: true }],
  newsPage: [async ({ page, report }, use) => use(new NewsPage(page, report)), { box: true }],
  articlePage: [async ({ page, report }, use) => use(new ArticlePage(page, report)), { box: true }],

  navigation: [
    async ({ report, homePage, leadershipPage, contactUsPage, newsPage }, use) =>
      use(new NavigationSteps(report, homePage, leadershipPage, contactUsPage, newsPage)),
    { box: true },
  ],
  leadership: [async ({ report, leadershipPage }, use) => use(new LeadershipSteps(report, leadershipPage)), { box: true }],
  leaderProfile: [async ({ report, leaderProfilePage }, use) => use(new LeaderProfileSteps(report, leaderProfilePage)), { box: true }],
  contactForm: [
    async ({ report, contactUsPage, writeGuard }, use) => use(new ContactFormSteps(report, contactUsPage, writeGuard)),
    { box: true },
  ],
  news: [async ({ report, newsPage, articlePage }, use) => use(new NewsSteps(report, newsPage, articlePage)), { box: true }],

  visitor: [
    async ({ testDataSeed }, use) => use(new VisitorGenerator(new Faker({ locale: [en], seed: testDataSeed }))),
    { box: true },
  ],
  contactRequestBuilder: [async ({ visitor }, use) => use(new ContactRequestBuilder(visitor)), { box: true }],
  // There is no database, so the client is a stub that answers from the seed. Every query goes to the log of the test.
  sql: [
    async ({ contactRequestBuilder, testLog }, use) =>
      use(new LoggingSqlClient(new StubSqlClient([new ContactRequestSeed(contactRequestBuilder).query()]), testLog.logger('SQL'))),
    { box: true },
  ],
  contactRequests: [async ({ sql }, use) => use(new ContactRequestRepository(sql)), { box: true }],
});
