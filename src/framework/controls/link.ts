import { Control } from './control';

/** A link to another page. */
export class Link extends Control {
  async click(): Promise<void> {
    await this.perform('Click', () => this.locator.click());
  }

  /** The address the link leads to, as it is written in the page (the `href` attribute). */
  href(): Promise<string> {
    return this.read('the address', async () => {
      const href = await this.locator.getAttribute('href');
      if (href === null) {
        throw new Error(`${this.name} has no "href" attribute`);
      }
      return href;
    });
  }
}
