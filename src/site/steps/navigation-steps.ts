import { expect } from '@playwright/test';
import { step, type StepHost, type StepRunner } from '@framework';
import type { ContactUsPage } from '@site/pages/contact-us-page';
import type { HomePage } from '@site/pages/home-page';
import type { LeadershipPage } from '@site/pages/leadership-page';
import type { NewsPage } from '@site/pages/news-page';

/** The ways a visitor moves from the home page to the other pages of the site. */
export class NavigationSteps implements StepHost {
  constructor(
    readonly report: StepRunner,
    private readonly home: HomePage,
    private readonly leadershipPage: LeadershipPage,
    private readonly contactUs: ContactUsPage,
    private readonly newsPage: NewsPage,
  ) {}

  @step('Open the home page')
  async openHomePage(): Promise<void> {
    await this.home.open();
    await expect(this.home.heading.locator, 'The home page must show its main heading').toBeVisible();
  }

  @step('Hover over "About Us" in the header')
  async hoverOverAboutUs(): Promise<void> {
    const menu = this.home.header.aboutUs;
    await menu.open();
    await expect(menu.item('Leadership').locator, 'The open menu "About Us" must show the link "Leadership"').toBeVisible();
  }

  @step('Click "Leadership" in the menu "About Us"')
  async openLeadershipFromAboutUsMenu(): Promise<void> {
    await this.home.header.aboutUs.item('Leadership').click();
    await expect.poll(() => this.leadershipPage.address(), 'The link must lead to the Leadership page').toBe(this.leadershipPage.path);
    await expect(this.leadershipPage.heading.locator, 'The Leadership page must show its heading').toBeVisible();
  }

  @step('Click "Contact Us" in the footer')
  async openContactUsFromFooter(): Promise<void> {
    await this.home.footer.contactUs.click();
    await expect.poll(() => this.contactUs.address(), 'The link must lead to the Contact Us page').toBe(this.contactUs.path);
    await expect(this.contactUs.heading.locator, 'The Contact Us page must show the heading of the form').toBeVisible();
    await expect(this.contactUs.form.submit.locator, 'The contact form must show the button "Submit"').toBeVisible();
  }

  @step('Click "News & Insights" in the header')
  async openNewsFromHeader(): Promise<void> {
    await this.home.header.newsAndInsights.click();
    await expect.poll(() => this.newsPage.address(), 'The link must lead to the News & Insights page').toBe(this.newsPage.path);
    await expect(this.newsPage.heading.locator, 'The News & Insights page must show its heading').toBeVisible();
  }
}
