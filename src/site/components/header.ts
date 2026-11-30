import type { Page } from '@playwright/test';
import { HoverMenu, Link, type ActionLog } from '@framework';

/** The header of the site. It is the same on every page. */
export class Header {
  /**
   * The menu counts as open when the hidden button next to the link says so.
   * The site keeps this button for screen readers.
   */
  readonly aboutUs: HoverMenu;
  readonly newsAndInsights: Link;

  constructor(page: Page, log: ActionLog) {
    const navigation = page.getByRole('navigation', { name: 'Header', exact: true });
    this.aboutUs = new HoverMenu(
      {
        trigger: navigation.getByRole('link', { name: 'About Us', exact: true }),
        openMark: navigation.getByRole('button', { name: 'About Us', exact: true, expanded: true }),
        items: navigation,
      },
      'menu "About Us" of the header',
      log,
    );
    this.newsAndInsights = new Link(
      navigation.getByRole('link', { name: 'News & Insights', exact: true }),
      'link "News & Insights" of the header',
      log,
    );
  }
}
