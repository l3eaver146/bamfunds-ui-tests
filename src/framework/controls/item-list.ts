import type { Locator } from '@playwright/test';

/**
 * A list of blocks of the same kind, for example cards.
 * `Item` is the class for one block. The list does not know this class: it gets a function that makes an item.
 */
export class ItemList<Item> {
  constructor(
    /** All the blocks of the list. Step classes use it only inside `expect`, for example for the count. */
    readonly locator: Locator,
    private readonly create: (root: Locator, index: number) => Item,
  ) {}

  /** The item with the given index. The first item has index 0. */
  at(index: number): Item {
    return this.create(this.locator.nth(index), index);
  }

  first(): Item {
    return this.at(0);
  }

  /** All the items that are in the list at this moment. */
  async all(): Promise<readonly Item[]> {
    const count = await this.locator.count();
    return Array.from({ length: count }, (_unused, index) => this.at(index));
  }
}
