import type { Locator } from '@playwright/test';
import { Link, TextBlock, type ActionLog } from '@framework';
import type { LeaderSummary } from '@site/models/leader-summary';

/** A card of one person on the Leadership page. The whole card is a link to the profile of the person. */
export class LeaderCard {
  readonly link: Link;
  private readonly text: TextBlock;

  constructor(root: Locator, name: string, log: ActionLog) {
    this.link = new Link(root, name, log);
    this.text = new TextBlock(root, name, log);
  }

  /**
   * Reads what the card shows.
   * The markup of a card has no roles and no names for its parts, so the card is read the way
   * a person reads it: the first line is the name, the second line is the job title.
   */
  async summary(): Promise<LeaderSummary> {
    const text = await this.text.text();
    const lines = text
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line !== '');
    const [name, jobTitle] = lines;
    if (lines.length !== 2 || name === undefined || jobTitle === undefined) {
      throw new Error(`${this.link.name} must show two lines (the name and the job title), but it shows: ${JSON.stringify(text)}`);
    }
    return { name, jobTitle, profilePath: await this.link.href() };
  }
}
