import { expect, type Locator, type Page } from '@playwright/test';
import { HoverMenu } from '@framework';
import { ActionRecorder } from '../support/action-recorder';
import { test } from '../support/offline-test';

/**
 * A page with a hover menu that opens with a delay, as a menu with an animation does.
 * The list of links comes into the page five animation frames after the mouse is over the title.
 * The footer has one more "Team" link outside the menu.
 */
const MENU_PAGE = `
  <nav aria-label="Main">
    <button type="button" id="about">About</button>
    <div id="panel"></div>
  </nav>
  <footer><a href="#team-in-footer">Team</a></footer>
  <script>
    const afterFrames = (frames, action) => (frames === 0 ? action() : requestAnimationFrame(() => afterFrames(frames - 1, action)));
    document.getElementById('about').addEventListener('mouseenter', () =>
      afterFrames(5, () => {
        document.getElementById('panel').innerHTML =
          '<ul aria-label="About menu"><li><a href="#team">Team</a></li><li><a href="#team-history">Team history</a></li></ul>';
      }),
    );
  </script>`;

function aboutMenu(page: Page, log: ActionRecorder): HoverMenu {
  const parts = {
    trigger: page.getByRole('button', { name: 'About' }),
    openMark: page.getByRole('list', { name: 'About menu' }),
    items: page.getByRole('navigation', { name: 'Main' }),
  };
  return new HoverMenu(parts, 'menu "About"', log);
}

/**
 * Counts the elements at this very moment, without waiting.
 * `toHaveCount` waits for the right number, so it would also pass when `open()` comes back before the menu is open.
 */
function countRightNow(locator: Locator): Promise<number> {
  return locator.count();
}

test.describe('HoverMenu', () => {
  test('open moves the mouse over the title and comes back only when the menu is open', async ({ page }) => {
    await page.setContent(MENU_PAGE);
    const log = new ActionRecorder();
    const openMark = page.getByRole('list', { name: 'About menu' });
    await expect(openMark).toHaveCount(0);

    await aboutMenu(page, log).open();

    expect(await countRightNow(openMark)).toBe(1);
    expect(log.messages()).toEqual(['Hover over menu "About"']);
  });

  /** The page has three links with "Team" in the text: "Team" and "Team history" in the menu, "Team" in the footer. */
  test('item finds the link with exactly this text, and only inside the menu', async ({ page }) => {
    await page.setContent(MENU_PAGE);
    const menu = aboutMenu(page, new ActionRecorder());
    await menu.open();

    const team = menu.item('Team');

    await expect(team.locator).toHaveCount(1);
    await expect(team.locator).toHaveAttribute('href', '#team');
    expect(team.name).toBe('link "Team" of menu "About"');
  });

  test('an item writes its click to the log of the menu and follows the link', async ({ page }) => {
    await page.setContent(MENU_PAGE);
    const log = new ActionRecorder();
    const menu = aboutMenu(page, log);
    await menu.open();

    await menu.item('Team history').click();

    expect(log.messages()).toEqual(['Hover over menu "About"', 'Click link "Team history" of menu "About"']);
    await expect(page).toHaveURL(/#team-history$/);
  });
});
