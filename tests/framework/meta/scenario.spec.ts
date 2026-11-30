import { expect, test } from '@playwright/test';
import { scenario, type ScenarioCard } from '@framework';
import { SEVERITY_TAGS, SUITE_TAGS } from '../../../src/framework/reporting/report-contract';

const CARD: ScenarioCard = {
  id: 'FW-01',
  title: 'Playwright gets the card of a scenario as tags and annotations',
  suite: 'regression',
  severity: 'low',
  area: 'framework',
  owner: 'Framework self-tests',
  requirement: 'Self-test of scenario()',
};

test.describe('scenario', () => {
  test('makes the title of the test from the id and the title of the card', () => {
    expect(scenario(CARD).title).toBe('FW-01 Playwright gets the card of a scenario as tags and annotations');
  });

  test('makes three tags: the suite, the severity and the area', () => {
    const { details } = scenario({ ...CARD, suite: 'smoke', severity: 'critical', area: 'contact-form' });

    expect(details.tag).toEqual(['@smoke', '@critical', '@contact-form']);
  });

  test('makes three annotations: the id, the owner and the requirement', () => {
    const { details } = scenario(CARD);

    expect(details.annotation).toEqual([
      { type: 'id', description: 'FW-01' },
      { type: 'owner', description: 'Framework self-tests' },
      { type: 'requirement', description: 'Self-test of scenario()' },
    ]);
  });

  // The summary reporter finds the suite and the severity of a test by these two lists of tags.
  for (const suite of ['smoke', 'regression'] as const) {
    test(`the tag of the suite "${suite}" is on the list that the summary reads`, () => {
      const { details } = scenario({ ...CARD, suite });

      expect(SUITE_TAGS).toContain(details.tag?.[0]);
    });
  }

  for (const severity of ['critical', 'high', 'medium', 'low'] as const) {
    test(`the tag of the severity "${severity}" is on the list that the summary reads`, () => {
      const { details } = scenario({ ...CARD, severity });

      expect(SEVERITY_TAGS).toContain(details.tag?.[1]);
    });
  }

  test('refuses a title with the at sign, because Playwright would read the word after it as a tag', () => {
    const declare = (): unknown => scenario({ ...CARD, id: 'CF-09', title: 'Send a message to info@example.com' });

    expect(declare).toThrow(
      'Scenario "CF-09 Send a message to info@example.com": a title must not have the "@" sign. Write the value in words.',
    );
  });

  test('refuses an id with the at sign for the same reason', () => {
    const declare = (): unknown => scenario({ ...CARD, id: '@CF-09' });

    expect(declare).toThrow('a title must not have the "@" sign');
  });
});

// The same card, now given to Playwright as the site tests do it: `test(scenario.title, scenario.details, …)`.
// A wrong shape of `details` would stop Playwright while it loads this file.
const declared = scenario(CARD);

/** Playwright adds the place in the code to every annotation. The check compares only what the card gives. */
test(declared.title, declared.details, ({}, testInfo) => {
  expect(testInfo.title).toBe('FW-01 Playwright gets the card of a scenario as tags and annotations');
  expect(testInfo.tags).toEqual(['@regression', '@low', '@framework']);
  expect(testInfo.annotations.map(({ type, description }) => ({ type, description }))).toEqual([
    { type: 'id', description: 'FW-01' },
    { type: 'owner', description: 'Framework self-tests' },
    { type: 'requirement', description: 'Self-test of scenario()' },
  ]);
});
