import { Control } from './control';

/** What the browser itself thinks about the value of an input (HTML constraint validation). */
export interface InputValidity {
  /** `false` when the browser will not let the form be sent with this value. */
  readonly valid: boolean;
  /** `true` when the value has a wrong format for the type of the input, for example for an email. */
  readonly typeMismatch: boolean;
  /**
   * The text of the message bubble. Every browser has its own words, so tests do not compare it.
   * `validity()` writes it to the log, so a person can still read it there.
   */
  readonly message: string;
}

/**
 * An input element with a counter of its `invalid` events. The counter lives on the element in the page,
 * so it is there for every later call of `locator.evaluate`.
 */
interface InputWithCounter extends HTMLElement {
  invalidEventCount?: number;
}

/** A field where a user types text: `<input>` or `<textarea>`. */
export class TextInput extends Control {
  async fill(value: string): Promise<void> {
    await this.perform(`Type ${JSON.stringify(value)} into`, () => this.locator.fill(value));
  }

  /**
   * The browser's own check of the value.
   * This state is not in the DOM and the message bubble is not a part of the page,
   * so the only way to read them is one call inside the page.
   */
  validity(): Promise<InputValidity> {
    return this.read('the browser validation', () =>
      this.locator.evaluate((element: HTMLInputElement | HTMLTextAreaElement) => ({
        valid: element.validity.valid,
        typeMismatch: element.validity.typeMismatch,
        message: element.validationMessage,
      })),
    );
  }

  /**
   * Starts to count the `invalid` events of the field, from 0.
   * The browser fires one such event on a field each time it refuses the value of the field when the form is submitted.
   * Call it before the click that submits the form. Then `invalidEventCount()` tells what the click did.
   * A second call only sets the counter back to 0. It does not add a second listener.
   */
  async startCountingInvalidEvents(): Promise<void> {
    await this.perform('Start counting the "invalid" events of', () =>
      this.locator.evaluate((element: InputWithCounter) => {
        if (element.invalidEventCount === undefined) {
          element.addEventListener('invalid', () => {
            element.invalidEventCount = (element.invalidEventCount ?? 0) + 1;
          });
        }
        element.invalidEventCount = 0;
      }),
    );
  }

  /** How many times the browser refused the value of the field since `startCountingInvalidEvents()`. */
  invalidEventCount(): Promise<number> {
    return this.read('the number of "invalid" events', () =>
      this.locator.evaluate((element: InputWithCounter) => {
        if (element.invalidEventCount === undefined) {
          throw new Error('Call startCountingInvalidEvents() first: the field has no counter of "invalid" events.');
        }
        return element.invalidEventCount;
      }),
    );
  }
}
