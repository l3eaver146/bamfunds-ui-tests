import { Control } from './control';

/** A piece of text that a user can only read: a title, a name, an error message. */
export class TextBlock extends Control {
  /** The text as a user sees it. */
  text(): Promise<string> {
    return this.read('the text', async () => (await this.locator.innerText()).trim());
  }
}
