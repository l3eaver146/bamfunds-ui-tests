import { expect } from '@playwright/test';
import { Dropdown } from '@framework';
import { ActionRecorder } from '../support/action-recorder';
import { test } from '../support/offline-test';

// The value of an option is not its visible text, as on many real sites.
const TOPIC_FORM = `
  <label>Topic
    <select>
      <option value="">Choose a topic</option>
      <option value="jobs">Careers</option>
      <option value="press">Media</option>
    </select>
  </label>`;

test.describe('Dropdown', () => {
  test('select chooses the option by its visible text and writes the action to the log', async ({ page }) => {
    await page.setContent(TOPIC_FORM);
    const log = new ActionRecorder();
    const topic = new Dropdown(page.getByLabel('Topic'), 'dropdown "Topic"', log);

    await topic.select('Media');

    await expect(topic.locator).toHaveValue('press');
    expect(log.messages()).toEqual(['Select "Media" in dropdown "Topic"']);
  });

  test('selectedLabel gives the visible text of the option that is chosen when the page opens', async ({ page }) => {
    await page.setContent(TOPIC_FORM);
    const topic = new Dropdown(page.getByLabel('Topic'), 'dropdown "Topic"', new ActionRecorder());

    expect(await topic.selectedLabel()).toBe('Choose a topic');
  });

  test('selectedLabel gives the visible text of a new choice, and writes what it read to the log', async ({ page }) => {
    await page.setContent(TOPIC_FORM);
    const log = new ActionRecorder();
    const topic = new Dropdown(page.getByLabel('Topic'), 'dropdown "Topic"', log);
    await topic.select('Careers');

    expect(await topic.selectedLabel()).toBe('Careers');
    expect(log.messages().at(-1)).toBe('Read the chosen option of dropdown "Topic": "Careers"');
  });
});
