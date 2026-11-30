import { expect } from '@playwright/test';
import { step, type StepHost, type StepRunner } from '@framework';
import type { CleanPage } from '../pages/clean-page';

/**
 * The checks of a title that need no page.
 * An object with methods is correct code. The rule `playwright/no-standalone-expect` reads such a method
 * as an `expect` outside a test, so the rule is off for step classes. This object shows that it stays off.
 */
const TITLE_CHECKS = {
  isShort(title: string): void {
    expect(title.length, 'A short title has at most 20 characters').toBeLessThanOrEqual(20);
  },
};

/**
 * Clean canary: a step class as the architecture wants it.
 * Every public method is a step. An action goes through a control. A locator is used only inside `expect`.
 */
export class CleanSteps implements StepHost {
  constructor(
    readonly report: StepRunner,
    private readonly cleanPage: CleanPage,
  ) {}

  @step('Click the button "Submit"')
  async submit(): Promise<void> {
    await this.cleanPage.submit.click();
  }

  @step((title: string) => `Check that the block has the title "${title}"`)
  async expectTitle(title: string): Promise<void> {
    await expect(this.cleanPage.block.title.locator, 'The block must show its title').toHaveText(title);
    await expect.poll(() => this.cleanPage.address(), 'The check must not leave the page').toBe('/');
    expect(this.words(title), 'The title must have at least one word').not.toEqual([]);
    expect(this.#letters(title), 'The title must not be empty').toBeGreaterThan(0);
    // A choice of a value is not a branch around a check: the check always runs.
    expect(this.firstWord(title), 'The first word must be the whole title or its start').toBe(title.includes(' ') ? this.firstWord(title) : title);
  }

  // This check waits for nothing, but the @step decorator takes only an `async` method.
  // So the rule `require-await` is off for step classes, and this method shows that it stays off.
  @step((title: string) => `Check that "${title}" is a short title`)
  async expectShortTitle(title: string): Promise<void> {
    TITLE_CHECKS.isShort(title);
  }

  // A helper is not a step. It is private or protected, so it needs no decorator.
  protected firstWord(text: string): string {
    return this.words(text).at(0) ?? '';
  }

  private readonly separator = (): string => ' ';

  private words(text: string): string[] {
    return text.split(this.separator());
  }

  #letters(text: string): number {
    return this.firstWord(text).length;
  }
}
