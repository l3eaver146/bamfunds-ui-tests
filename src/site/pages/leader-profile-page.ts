import type { Page } from '@playwright/test';
import { Link, Picture, TextBlock, type ActionLog } from '@framework';
import { SitePage } from './site-page';

/** The profile of one person: photo, name, job title, biography and links to the neighbour profiles. */
export class LeaderProfilePage extends SitePage {
  readonly previousProfile: Link;
  readonly nextProfile: Link;
  readonly allLeaders: Link;

  constructor(page: Page, log: ActionLog) {
    super(page, log);
    this.previousProfile = new Link(this.main.getByRole('link', { name: 'Previous Profile', exact: true }), 'link "Previous Profile"', log);
    this.nextProfile = new Link(this.main.getByRole('link', { name: 'Next Profile', exact: true }), 'link "Next Profile"', log);
    this.allLeaders = new Link(this.main.getByRole('link', { name: 'See our leaders', exact: true }), 'link "See our leaders"', log);
  }

  /**
   * A line of the profile with exactly this text.
   * The profile has no headings, so the name and the job title are found by their own text.
   */
  line(text: string): TextBlock {
    return new TextBlock(this.main.getByText(text, { exact: true }), `line "${text}" of the profile`, this.log);
  }

  /** The photo whose text for screen readers has the given name in it. */
  photoOf(name: string): Picture {
    return new Picture(this.main.getByRole('img', { name }), `photo of ${name}`, this.log);
  }
}
