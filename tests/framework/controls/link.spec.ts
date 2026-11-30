import { expect } from '@playwright/test';
import { Link } from '@framework';
import { ActionRecorder } from '../support/action-recorder';
import { PAGE_ORIGIN } from '../support/fake-server';
import { test } from '../support/offline-test';

test.describe('Link', () => {
  test('click writes the action to the log and follows the link', async ({ page, server }) => {
    server.addPage('/', '<a href="/team">Team</a>');
    server.addPage('/team', '<h1>Our team</h1>');
    await page.goto(`${PAGE_ORIGIN}/`);
    const log = new ActionRecorder();

    await new Link(page.getByRole('link', { name: 'Team' }), 'link "Team"', log).click();

    expect(log.messages()).toEqual(['Click link "Team"']);
    await expect(page).toHaveURL(`${PAGE_ORIGIN}/team`);
    await expect(page.getByRole('heading')).toHaveText('Our team');
  });

  test('href gives the address as it is written in the page, and writes it to the log', async ({ page }) => {
    await page.setContent('<a href="/team?tab=history">Team</a>');
    const log = new ActionRecorder();
    const link = new Link(page.getByRole('link', { name: 'Team' }), 'link "Team"', log);

    expect(await link.href()).toBe('/team?tab=history');
    expect(log.messages()).toEqual(['Read the address of link "Team": "/team?tab=history"']);
  });

  test('href fails with the name of the link when the element has no address', async ({ page }) => {
    await page.setContent('<a>Team</a>');
    const log = new ActionRecorder();
    const link = new Link(page.getByText('Team'), 'link "Team"', log);

    await expect(link.href()).rejects.toThrow('link "Team" has no "href" attribute');
    expect(log.messages()).toEqual([]);
  });
});
