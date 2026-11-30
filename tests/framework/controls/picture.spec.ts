import { expect } from '@playwright/test';
import { Picture } from '@framework';
import { ActionRecorder } from '../support/action-recorder';
import { PAGE_ORIGIN } from '../support/fake-server';
import { test } from '../support/offline-test';

/** A small square picture that lives inside its own address, so the browser needs no server to show it. */
const INLINE_PICTURE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>')}`;

/** The fake server has no such file, so the browser gets an error in the place of the picture. */
const MISSING_PICTURE = `${PAGE_ORIGIN}/missing.png`;

test.describe('Picture', () => {
  test('isLoaded is true for a picture that the browser has got, and the log shows what was read', async ({ page }) => {
    await page.setContent(`<img alt="Logo" src="${INLINE_PICTURE}">`);
    const log = new ActionRecorder();
    const logo = new Picture(page.getByAltText('Logo'), 'picture "Logo"', log);

    expect(await logo.isLoaded()).toBe(true);
    expect(log.messages()).toEqual(['Read the loaded state of picture "Logo": true']);
  });

  /**
   * `complete` is true when the browser has stopped loading the file, with or without success.
   * So `false` in the last check means "broken", not "still loading".
   */
  test('isLoaded is false for a broken picture, also when the element itself is visible', async ({ page }) => {
    await page.setContent(`<img alt="Portrait" width="40" height="40" src="${MISSING_PICTURE}">`);
    const portrait = new Picture(page.getByAltText('Portrait'), 'picture "Portrait"', new ActionRecorder());
    await expect(portrait.locator).toHaveJSProperty('complete', true);

    await expect(portrait.locator).toBeVisible();
    expect(await portrait.isLoaded()).toBe(false);
  });
});
