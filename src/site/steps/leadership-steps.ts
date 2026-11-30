import { expect } from '@playwright/test';
import { step, type StepHost, type StepRunner } from '@framework';
import type { LeaderDirectory } from '@site/models/leader-directory';
import type { LeaderSummary } from '@site/models/leader-summary';
import type { LeadershipPage } from '@site/pages/leadership-page';

/** The names that a test expects, at least one: "exactly these people" says nothing when the list of names is empty. */
type ExpectedNames = readonly [string, ...string[]];

/** What a visitor does and sees on the Leadership page. */
export class LeadershipSteps implements StepHost {
  constructor(
    readonly report: StepRunner,
    private readonly leadershipPage: LeadershipPage,
  ) {}

  /**
   * The check has two sides: every name has a card, and the count says that the group has no other card.
   * The cards are below the first screen, so the step scrolls to them first: the screenshot of the step must show them.
   */
  @step((names: ExpectedNames) => `Check that the group "Founders" shows exactly these people: ${names.join(', ')}`)
  async expectFounders(names: ExpectedNames): Promise<void> {
    const founders = this.leadershipPage.founders;
    await founders.cards.first().link.scrollIntoView();
    for (const name of names) {
      await expect(founders.cardOf(name).link.locator, `The group "Founders" must show a card with the name "${name}"`).toBeVisible();
    }
    await expect(founders.cards.locator, 'The group "Founders" must have one card for each founder and no other card').toHaveCount(
      names.length,
    );
  }

  @step('Read the cards of all the leaders')
  async readDirectory(): Promise<LeaderDirectory> {
    await expect(this.leadershipPage.cards.first().link.locator, 'The Leadership page must show leader cards').toBeVisible();
    return await this.leadershipPage.directory();
  }

  /** After the click `address()` gives the address of the profile: it reads the browser, not the page object. */
  @step((leader: LeaderSummary) => `Click the card of ${leader.name} in the group "Founders"`)
  async openFounderProfile(leader: LeaderSummary): Promise<void> {
    await this.leadershipPage.founders.cardOf(leader.name).link.click();
    await expect.poll(() => this.leadershipPage.address(), 'The card must lead to the address written in its link').toBe(leader.profilePath);
  }

  @step('Check that the Leadership page is open')
  async expectOpened(): Promise<void> {
    await expect.poll(() => this.leadershipPage.address(), 'The address must be the address of the Leadership page').toBe(this.leadershipPage.path);
    await expect(this.leadershipPage.heading.locator, 'The Leadership page must show its heading').toBeVisible();
  }
}
