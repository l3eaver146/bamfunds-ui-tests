import { expect } from '@playwright/test';
import { step, type Link, type StepHost, type StepRunner } from '@framework';
import type { LeaderSummary } from '@site/models/leader-summary';
import type { LeaderProfilePage } from '@site/pages/leader-profile-page';

/** What a visitor does and sees on the profile page of one leader. */
export class LeaderProfileSteps implements StepHost {
  constructor(
    readonly report: StepRunner,
    private readonly profile: LeaderProfilePage,
  ) {}

  /**
   * The card and the profile are two views of one record.
   * So the expected name and job title come from the card that was read on the Leadership page.
   */
  @step((leader: LeaderSummary) => `Check that the page is the profile of ${leader.name}, ${leader.jobTitle}`)
  async expectProfileOf(leader: LeaderSummary): Promise<void> {
    await expect.poll(() => this.profile.address(), 'The address must be the address from the card of this leader').toBe(leader.profilePath);
    await expect(this.profile.line(leader.name).locator, `The profile must show the name "${leader.name}"`).toBeVisible();
    await expect(this.profile.line(leader.jobTitle).locator, `The profile must show the job title "${leader.jobTitle}"`).toBeVisible();
    await expect.poll(() => this.profile.title(), 'The title of the browser tab must have the name of the leader').toContain(leader.name);
  }

  /**
   * For the step after a profile link. A link to the page itself would leave the visitor on the profile of the same person,
   * and a check that takes its expected values from the address of the link would then be true for the wrong reason.
   */
  @step((leader: LeaderSummary) => `Check that the page is the profile of another person, not of ${leader.name}`)
  async expectNotProfileOf(leader: LeaderSummary): Promise<void> {
    await expect
      .poll(() => this.profile.address(), `The link must lead to the profile of another person, not to the profile of ${leader.name}`)
      .not.toBe(leader.profilePath);
  }

  /** A broken image is also "visible", so the step asks the browser if it has the picture. */
  @step((leader: LeaderSummary) => `Check that the profile shows a loaded photo of ${leader.name}`)
  async expectPhotoOf(leader: LeaderSummary): Promise<void> {
    const photo = this.profile.photoOf(leader.name);
    await expect(photo.locator, `The profile must show a photo that is named after ${leader.name}`).toBeVisible();
    await expect.poll(() => photo.isLoaded(), 'The browser must load the photo file').toBe(true);
  }

  /** Returns the address that the link promised and the browser opened: the test finds the card of this address. */
  @step('Click "Next Profile"')
  openNextProfile(): Promise<string> {
    return this.follow(this.profile.nextProfile);
  }

  @step('Click "Previous Profile"')
  async openPreviousProfile(): Promise<void> {
    await this.follow(this.profile.previousProfile);
  }

  @step('Click "See our leaders"')
  async openLeadershipPage(): Promise<void> {
    await this.profile.allLeaders.click();
  }

  /** Clicks a link to a neighbour profile, waits for the address written in the link, and returns this address. */
  private async follow(link: Link): Promise<string> {
    const target = await link.href();
    await link.click();
    await expect.poll(() => this.profile.address(), `The ${link.name} must lead to the address written in it`).toBe(target);
    return target;
  }
}
