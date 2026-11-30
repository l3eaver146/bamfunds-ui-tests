import { Control } from './control';

/** A list where a user chooses one option: a native `<select>`. */
export class Dropdown extends Control {
  /** Chooses the option with the given visible text. */
  async select(label: string): Promise<void> {
    await this.perform(`Select "${label}" in`, () => this.locator.selectOption({ label }));
  }

  /** The visible text of the chosen option. A user sees it, but the DOM has no attribute for it. */
  selectedLabel(): Promise<string> {
    return this.read('the chosen option', () =>
      this.locator.evaluate((select: HTMLSelectElement) => select.selectedOptions[0]?.label ?? ''),
    );
  }
}
