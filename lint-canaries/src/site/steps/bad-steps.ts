// A step class takes only `expect` from Playwright: no `test`, and no types of the browser.
import { expect, test } from '@playwright/test'; // expect-lint: no-restricted-imports
import type { Page } from '@playwright/test'; // expect-lint: no-restricted-imports
// The other package names of Playwright give the same `expect` and the same types, so they are closed here.
import 'playwright/test'; // expect-lint: no-restricted-imports
import 'playwright-core'; // expect-lint: no-restricted-imports
import { step, type StepHost, type StepRunner } from '@framework';
import type { CleanPage } from '../pages/clean-page';
// The import rules of the whole site layer also work in a step class.
import '../../framework/clean-control'; // expect-lint: no-restricted-imports
import '../../../tests/site/clean-cases'; // expect-lint: no-restricted-imports

/** A decorator that is not `@step`. */
function logged<Method>(method: Method): Method {
  return method;
}

export class BadSteps implements StepHost {
  constructor(
    readonly report: StepRunner,
    private readonly cleanPage: CleanPage,
    private readonly page: Page,
  ) {}

  // A public method without a decorator runs outside every step.
  async noDecorator(): Promise<void> { // expect-lint: no-restricted-syntax
    await this.cleanPage.submit.click();
  }

  // A function in a field is a method without a decorator in other words.
  readonly inField = async (): Promise<void> => { // expect-lint: no-restricted-syntax
    await this.cleanPage.submit.click();
  };

  // Another decorator does not make a step. ESLint reports the method from its first decorator.
  @logged // expect-lint: no-restricted-syntax
  async otherDecorator(): Promise<void> {
    await this.cleanPage.submit.click();
  }

  // A step class gets its objects through the constructor.
  @step('Create an object')
  async createsObject(): Promise<void> {
    const seen = new Set<string>(); // expect-lint: no-restricted-syntax
    await expect.poll(() => seen.size, 'A new set must be empty').toBe(0);
  }

  // A step is opened by @step, not by hand.
  @step('Open a step by hand')
  async opensStep(): Promise<void> {
    await test.step('Inner step', async () => { // expect-lint: no-restricted-syntax
      await this.cleanPage.submit.click();
    });
  }

  // Network code lives in the framework.
  @step('Change the network')
  async changesNetwork(): Promise<void> {
    await this.page.unrouteAll(); // expect-lint: no-restricted-syntax
  }

  // An action goes through a method of the control. One line for one forbidden action.
  @step('Act on the locator of a control')
  async actsOnLocator(): Promise<void> {
    const control = this.cleanPage.submit;
    await control.locator.click(); // expect-lint: no-restricted-syntax
    await control.locator.dblclick(); // expect-lint: no-restricted-syntax
    await control.locator.tap(); // expect-lint: no-restricted-syntax
    await control.locator.hover(); // expect-lint: no-restricted-syntax
    await control.locator.fill('text'); // expect-lint: no-restricted-syntax
    await control.locator.clear(); // expect-lint: no-restricted-syntax
    await control.locator.type('text'); // expect-lint: no-restricted-syntax, @typescript-eslint/no-deprecated
    await control.locator.pressSequentially('text'); // expect-lint: no-restricted-syntax
    await control.locator.press('Enter'); // expect-lint: no-restricted-syntax
    await control.locator.check(); // expect-lint: no-restricted-syntax
    await control.locator.uncheck(); // expect-lint: no-restricted-syntax
    await control.locator.setChecked(true); // expect-lint: no-restricted-syntax
    await control.locator.selectOption('one'); // expect-lint: no-restricted-syntax
    await control.locator.selectText(); // expect-lint: no-restricted-syntax
    await control.locator.setInputFiles('file.txt'); // expect-lint: no-restricted-syntax
    await control.locator.dragTo(control.locator); // expect-lint: no-restricted-syntax
    await control.locator.focus(); // expect-lint: no-restricted-syntax
    await control.locator.blur(); // expect-lint: no-restricted-syntax
    await control.locator.scrollIntoViewIfNeeded(); // expect-lint: no-restricted-syntax
    await control.locator.evaluate((element) => element.id); // expect-lint: no-restricted-syntax
    await control.locator.evaluateAll((elements) => elements.length); // expect-lint: no-restricted-syntax
    await control.locator.evaluateHandle((element) => element.id); // expect-lint: no-restricted-syntax
    await control.locator.dispatchEvent('click'); // expect-lint: no-restricted-syntax
    // The action is also found at the end of a longer chain.
    await control.locator.first().click(); // expect-lint: no-restricted-syntax
  }

  // A caught error hides a failed check: the method ends in the usual way, and the test stays green.
  @step('Check the title, and hide the error')
  async hidesError(): Promise<void> {
    try { // expect-lint: no-restricted-syntax
      await expect(this.cleanPage.block.title.locator, 'The block must show its title').toHaveText('Title');
    } catch {
      await this.cleanPage.submit.click();
    }
    await this.cleanPage.submit.click().catch(() => undefined); // expect-lint: no-restricted-syntax
    // The same without the word `catch`. One line for one way to drop the error of a promise.
    await this.cleanPage.submit.click().then(undefined, () => undefined); // expect-lint: no-restricted-syntax
    await Promise.allSettled([this.cleanPage.submit.click()]); // expect-lint: no-restricted-syntax
    await Promise.any([this.cleanPage.submit.click()]); // expect-lint: no-restricted-syntax
    await Promise.race([this.cleanPage.submit.click()]); // expect-lint: no-restricted-syntax
  }

  // A branch can skip the checks under it. One line for one form of a branch.
  @step('Check the title, but not always')
  async checksSometimes(title: string, shown: boolean, other?: CleanPage): Promise<void> {
    if (title === '') { // expect-lint: no-restricted-syntax
      return; // expect-lint: no-restricted-syntax
    }
    switch (title) { // expect-lint: no-restricted-syntax
      default:
        await this.cleanPage.submit.click();
    }
    shown && expect(title, 'The title must be "Title"').toBe('Title'); // expect-lint: no-restricted-syntax, @typescript-eslint/no-unused-expressions
    shown ? expect(title, 'The title must be "Title"').toBe('Title') : undefined; // expect-lint: no-restricted-syntax, @typescript-eslint/no-unused-expressions
    await (shown && this.cleanPage.submit.click()); // expect-lint: no-restricted-syntax
    await (shown ? this.cleanPage.submit.click() : undefined); // expect-lint: no-restricted-syntax
    // An optional call does nothing when the object is not there.
    other?.submit.locator.first(); // expect-lint: no-restricted-syntax
    await other?.submit.click(); // expect-lint: no-restricted-syntax
  }

  // A step can also leave early without `if`. One line for one way.
  @step('Check the titles, but leave early')
  async leavesEarly(titles: readonly string[]): Promise<void> {
    let left = titles.length;
    while (left > 0) { // expect-lint: no-restricted-syntax
      left -= 1;
    }
    do { // expect-lint: no-restricted-syntax
      left += 1;
    } while (left < titles.length);
    for (const title of titles) {
      expect(title, 'The title must be "Title"').toBe('Title');
      break; // expect-lint: no-restricted-syntax
    }
    for (const title of titles) {
      expect(title, 'The title must be "Title"').toBe('Title');
      continue; // expect-lint: no-restricted-syntax
    }
    for (const title of titles) {
      expect(title, 'The title must be "Title"').toBe('Title');
      return; // expect-lint: no-restricted-syntax
    }
    for (const title of titles) {
      expect(title, 'The title must be "Title"').toBe('Title');
      return undefined; // expect-lint: no-restricted-syntax
    }
  }

  // A check without a message fails with the words of Playwright only. One line for one form of `expect`.
  @step('Check the title, and do not say what must be true')
  async checksWithoutMessage(title: string): Promise<void> {
    expect(title).toBe('Title'); // expect-lint: no-restricted-syntax
    expect.soft(title).toBe('Title'); // expect-lint: no-restricted-syntax
    await expect.poll(() => title).toBe('Title'); // expect-lint: no-restricted-syntax
    await expect(this.cleanPage.block.title.locator).toHaveText('Title'); // expect-lint: no-restricted-syntax
  }
}
