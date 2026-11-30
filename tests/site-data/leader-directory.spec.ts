import { expect, test } from '@playwright/test';
import { LeaderDirectory } from '@site/models/leader-directory';
import type { LeaderSummary } from '@site/models/leader-summary';

const FIRST: LeaderSummary = { name: 'First Leader', jobTitle: 'Managing Partner', profilePath: '/about-us/leadership/first-leader' };
const SECOND: LeaderSummary = { name: 'Second Leader', jobTitle: 'Chief Risk Officer', profilePath: '/about-us/leadership/second-leader' };

test.describe('LeaderDirectory', () => {
  test('finds a leader by the name and by the profile address', () => {
    const directory = new LeaderDirectory([FIRST, SECOND]);

    expect(directory.byName('Second Leader')).toEqual(SECOND);
    expect(directory.byProfilePath('/about-us/leadership/first-leader')).toEqual(FIRST);
  });

  /** LD-02 takes the expected name and job title of a profile from the card. With no card there is nothing to compare with. */
  test('refuses a name and an address that no card has', () => {
    const directory = new LeaderDirectory([FIRST, SECOND]);

    expect(() => directory.byName('Nobody')).toThrow('The Leadership page must have exactly one card with the name "Nobody", but it has 0');
    expect(() => directory.byProfilePath('/about-us/leadership/nobody')).toThrow(
      'The Leadership page must have exactly one card with the profile address "/about-us/leadership/nobody", but it has 0',
    );
  });

  /** With two cards for one name or one address, the first of them would be a guess. */
  test('refuses a name and an address that two cards share', () => {
    const twin: LeaderSummary = { ...FIRST, jobTitle: 'Partner' };
    const directory = new LeaderDirectory([FIRST, twin, SECOND]);

    expect(() => directory.byName('First Leader')).toThrow('The Leadership page must have exactly one card with the name "First Leader", but it has 2');
    expect(() => directory.byProfilePath('/about-us/leadership/first-leader')).toThrow(
      'The Leadership page must have exactly one card with the profile address "/about-us/leadership/first-leader", but it has 2',
    );
  });
});
