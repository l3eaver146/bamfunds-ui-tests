import type { Page } from '@playwright/test';
import { ItemList, TextBlock, type ActionLog } from '@framework';
import { LeaderCard } from '@site/components/leader-card';
import { LeaderGroup } from '@site/components/leader-group';
import { LeaderDirectory } from '@site/models/leader-directory';
import type { LeaderSummary } from '@site/models/leader-summary';
import { SitePage } from './site-page';

/** The page "About Us" > "Leadership": the people of the firm in titled groups. */
export class LeadershipPage extends SitePage {
  readonly path = '/about-us/leadership';
  readonly heading: TextBlock;
  readonly founders: LeaderGroup;
  /**
   * Every card of the page, from all the groups.
   * A card is a link to a profile page, and it is found by its address with a CSS selector:
   * the cards have no role or label of their own, and their groups can change.
   */
  readonly cards: ItemList<LeaderCard>;

  constructor(page: Page, log: ActionLog) {
    super(page, log);
    this.heading = new TextBlock(this.main.getByRole('heading', { name: 'Our leadership team', exact: true }), 'heading "Our leadership team"', log);
    this.founders = new LeaderGroup(this.main, 'Founders', log);
    this.cards = new ItemList(
      this.main.locator(`a[href^="${this.path}/"]`),
      (card, index) => new LeaderCard(card, `leader card ${String(index + 1)}`, log),
    );
  }

  /** The cards that the page shows at this moment, as data. */
  async directory(): Promise<LeaderDirectory> {
    const leaders: LeaderSummary[] = [];
    for (const card of await this.cards.all()) {
      leaders.push(await card.summary());
    }
    return new LeaderDirectory(leaders);
  }
}
