import { expect } from '@playwright/test';
import { TextBlock } from '@framework';
import { ActionRecorder } from '../support/action-recorder';
import { test } from '../support/offline-test';

test.describe('TextBlock', () => {
  /** `<pre>` keeps every space of its text, so the page really shows the spaces around the words. */
  test('text gives the text without the spaces and line breaks around it', async ({ page }) => {
    await page.setContent('<pre>\n\n   Thank you for your message.  \n</pre>');
    const block = new TextBlock(page.getByText('Thank you'), 'message "Thank you"', new ActionRecorder());

    expect(await block.text()).toBe('Thank you for your message.');
  });

  test('text gives what a user sees: a hidden part of the element is not in it', async ({ page }) => {
    await page.setContent('<h1>Leadership <span style="display: none">(draft)</span></h1>');
    const title = new TextBlock(page.getByRole('heading'), 'page title', new ActionRecorder());

    expect(await title.text()).toBe('Leadership');
  });

  test('text writes what it read to the log', async ({ page }) => {
    await page.setContent('<h1>Leadership</h1>');
    const log = new ActionRecorder();

    await new TextBlock(page.getByRole('heading'), 'page title', log).text();

    expect(log.messages()).toEqual(['Read the text of page title: "Leadership"']);
  });
});
