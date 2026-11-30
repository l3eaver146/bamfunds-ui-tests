import { expect } from '@playwright/test';
import { Control } from '@framework';
import { ActionRecorder } from '../support/action-recorder';
import { test } from '../support/offline-test';

/** `Control` is abstract, so the test needs a class of its own. It adds nothing: the test checks only what every control gets. */
class Note extends Control {}

test.describe('Control', () => {
  test('scrollIntoView writes the action to the log and brings the element into the window', async ({ page }) => {
    await page.setContent('<div style="height: 3000px">A long page</div><p>The last line</p>');
    const log = new ActionRecorder();
    const note = new Note(page.getByText('The last line'), 'note "The last line"', log);
    await expect(note.locator).not.toBeInViewport();

    await note.scrollIntoView();

    expect(log.messages()).toEqual(['Scroll to note "The last line"']);
    await expect(note.locator).toBeInViewport();
  });
});
