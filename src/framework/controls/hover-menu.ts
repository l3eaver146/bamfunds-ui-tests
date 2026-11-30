import type { Locator } from '@playwright/test';
import type { ActionLog } from '../reporting/report';
import { Control } from './control';
import { Link } from './link';

/** The parts of the page that make a hover menu. */
export interface HoverMenuParts {
  /** The element a user moves the mouse over. */
  readonly trigger: Locator;
  /** An element that is in the page only while the menu is open. */
  readonly openMark: Locator;
  /** The part of the page where the links of the menu appear. */
  readonly items: Locator;
}

/** A menu that opens when the mouse is over its title. */
export class HoverMenu extends Control {
  private readonly openMark: Locator;
  private readonly items: Locator;

  constructor(parts: HoverMenuParts, name: string, log: ActionLog) {
    super(parts.trigger, name, log);
    this.openMark = parts.openMark;
    this.items = parts.items;
  }

  /**
   * Moves the mouse over the title and waits until the menu is open.
   * The wait is here, so no caller can click an item of a menu that is still closed.
   */
  async open(): Promise<void> {
    await this.perform('Hover over', async () => {
      await this.locator.hover();
      await this.openMark.waitFor({ state: 'attached' });
    });
  }

  /** The link of the menu with the given text. */
  item(text: string): Link {
    return new Link(this.items.getByRole('link', { name: text, exact: true }), `link "${text}" of ${this.name}`, this.log);
  }
}
