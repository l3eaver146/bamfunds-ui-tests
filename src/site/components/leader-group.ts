import type { Locator } from '@playwright/test';
import { ItemList, type ActionLog } from '@framework';
import { LeaderCard } from './leader-card';

/** A titled group of cards on the Leadership page, for example "Founders". */
export class LeaderGroup {
  readonly cards: ItemList<LeaderCard>;
  /** A group has no role and no label. It is the block around its title. */
  private readonly root: Locator;

  constructor(
    main: Locator,
    private readonly name: string,
    private readonly log: ActionLog,
  ) {
    const title = main.getByText(name, { exact: true });
    this.root = title.locator('..');
    this.cards = new ItemList(
      this.root.getByRole('link'),
      (card, index) => new LeaderCard(card, `card ${String(index + 1)} of the group "${name}"`, log),
    );
  }

  /**
   * The card of the group that shows the given name.
   * `has` takes a locator that is searched inside each card, so the name line starts from the page, not from the group.
   */
  cardOf(leaderName: string): LeaderCard {
    const nameLine = this.root.page().getByText(leaderName, { exact: true });
    return new LeaderCard(
      this.root.getByRole('link').filter({ has: nameLine }),
      `card of ${leaderName} in the group "${this.name}"`,
      this.log,
    );
  }
}
