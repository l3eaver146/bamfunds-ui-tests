import { expect, type Page } from '@playwright/test';
import { ItemList, TextBlock } from '@framework';
import { ActionRecorder } from '../support/action-recorder';
import { test } from '../support/offline-test';

const PEOPLE_PAGE = '<ul><li>Ann</li><li>Bob</li><li>Cid</li></ul>';

/** A list of the people of the page. The name of each item has its position, so a test can see which index the list gave. */
function peopleList(page: Page): ItemList<TextBlock> {
  const log = new ActionRecorder();
  return new ItemList(page.getByRole('listitem'), (root, index) => new TextBlock(root, `person ${String(index)}`, log));
}

test.describe('ItemList', () => {
  test('at gives the item with the given index, counted from 0', async ({ page }) => {
    await page.setContent(PEOPLE_PAGE);

    const second = peopleList(page).at(1);

    expect(second.name).toBe('person 1');
    await expect(second.locator).toHaveText('Bob');
  });

  test('first gives the item with index 0', async ({ page }) => {
    await page.setContent(PEOPLE_PAGE);

    const first = peopleList(page).first();

    expect(first.name).toBe('person 0');
    await expect(first.locator).toHaveText('Ann');
  });

  test('all gives every item of the list in the order of the page', async ({ page }) => {
    await page.setContent(PEOPLE_PAGE);

    const people = await peopleList(page).all();

    expect(people.map((person) => person.name)).toEqual(['person 0', 'person 1', 'person 2']);
    expect(await Promise.all(people.map((person) => person.text()))).toEqual(['Ann', 'Bob', 'Cid']);
  });

  test('all gives no items for a list that is not on the page', async ({ page }) => {
    await page.setContent('<p>Nobody is here.</p>');

    expect(await peopleList(page).all()).toEqual([]);
  });

  test('locator finds all the blocks of the list, for a check of their number', async ({ page }) => {
    await page.setContent(PEOPLE_PAGE);

    await expect(peopleList(page).locator).toHaveCount(3);
  });
});
