import { expect } from '@playwright/test';
import { Button } from '@framework';
import { ActionRecorder } from '../support/action-recorder';
import { test } from '../support/offline-test';

test.describe('Button', () => {
  test('click writes the action to the log and clicks the element', async ({ page }) => {
    await page.setContent(`<button onclick="this.textContent = 'Done'">Go</button>`);
    const log = new ActionRecorder();
    const button = new Button(page.getByRole('button'), 'button "Go"', log);

    await button.click();

    expect(log.messages()).toEqual(['Click button "Go"']);
    await expect(button.locator).toHaveText('Done');
  });

  /** The page calls this function from its click handler. It copies the log as it is at that moment. */
  test('click writes the action before the click happens, so the log also shows a click that fails', async ({ page }) => {
    const log = new ActionRecorder();
    const logAtTheClick: string[] = [];
    await page.exposeFunction('tellTheTest', () => {
      logAtTheClick.push(...log.messages());
    });
    await page.setContent('<button onclick="tellTheTest()">Go</button>');

    await new Button(page.getByRole('button'), 'button "Go"', log).click();

    await expect.poll(() => logAtTheClick).toEqual(['Click button "Go"']);
  });
});
