import { Control } from './control';

/** Something a user clicks to start an action. */
export class Button extends Control {
  async click(): Promise<void> {
    await this.perform('Click', () => this.locator.click());
  }
}
