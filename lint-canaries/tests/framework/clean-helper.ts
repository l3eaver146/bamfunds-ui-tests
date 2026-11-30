import type { Page } from '@playwright/test';

/** Clean canary: a helper of the self-tests. A self-test works with the page directly. */
export async function showButton(page: Page, name: string): Promise<void> {
  await page.setContent(`<button>${name}</button>`);
}
