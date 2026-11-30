import type { Locator } from '@playwright/test';
import type { ActionLog } from '../reporting/report';

/**
 * One element of a page that a user sees or works with: a button, a field, a line of text.
 *
 * A control knows how to act on its element and how to read it, and it writes this to the log.
 * It does not check anything. A check is written in a step class:
 * `expect(control.locator)` for what is in the DOM, `expect.poll(() => control.someValue())` for the rest.
 */
export abstract class Control {
  constructor(
    /** Where the element is on the page. Step classes use it only inside `expect`. */
    readonly locator: Locator,
    /** The name of the control in the log and in messages, for example `button "Submit"`. */
    readonly name: string,
    protected readonly log: ActionLog,
  ) {}

  /** Scrolls the page until the element is in view, so the screenshot of the step shows it. */
  async scrollIntoView(): Promise<void> {
    await this.perform('Scroll to', () => this.locator.scrollIntoViewIfNeeded());
  }

  /** Writes the action to the log (`<verb> <name of the control>`) and then does it. */
  protected perform<Result>(verb: string, action: () => Promise<Result>): Promise<Result> {
    this.log.action(`${verb} ${this.name}`);
    return action();
  }

  /** Reads a value from the element and writes it to the log as evidence. */
  protected async read<Value>(what: string, getter: () => Promise<Value>): Promise<Value> {
    const value = await getter();
    this.log.action(`Read ${what} of ${this.name}: ${JSON.stringify(value)}`);
    return value;
  }
}
