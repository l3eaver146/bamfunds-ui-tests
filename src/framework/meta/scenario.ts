import type { TestDetails } from '@playwright/test';
import { ANNOTATION } from '../reporting/report-contract';

/** When a test runs. `smoke`: the short run after every change. `regression`: only in the full run. */
export type Suite = 'smoke' | 'regression';

/** How bad it is for the business when the checked behaviour is broken. */
export type Severity = 'critical' | 'high' | 'medium' | 'low';

/** The facts about one scenario. A person writes them once, next to the test. */
export interface ScenarioCard {
  /** A short id that stays the same when the title changes, for example `CF-03`. */
  readonly id: string;
  /** What the scenario proves, in plain words. */
  readonly title: string;
  readonly suite: Suite;
  readonly severity: Severity;
  /** The part of the product, for example `contact-form`. */
  readonly area: string;
  /** The person who answers for the test. */
  readonly owner: string;
  /** Where the expected result comes from, for example a point of the task. */
  readonly requirement: string;
}

/** A scenario in the form that Playwright takes: `test(scenario.title, scenario.details, …)`. */
export interface Scenario {
  readonly title: string;
  readonly details: TestDetails;
}

/**
 * Makes the title, the tags and the annotations of a test from one description.
 *
 * Tags are for choosing tests (`--grep @smoke`): the suite, the severity and the area.
 * Annotations are for reading in the report: the id, the owner and the requirement.
 * A title with the "@" sign is an error: Playwright reads every `@word` in a title as one more tag.
 */
export function scenario(card: ScenarioCard): Scenario {
  const title = `${card.id} ${card.title}`;
  if (title.includes('@')) {
    throw new Error(`Scenario "${title}": a title must not have the "@" sign. Write the value in words.`);
  }
  return {
    title,
    details: {
      tag: [`@${card.suite}`, `@${card.severity}`, `@${card.area}`],
      annotation: [
        { type: ANNOTATION.id, description: card.id },
        { type: ANNOTATION.owner, description: card.owner },
        { type: ANNOTATION.requirement, description: card.requirement },
      ],
    },
  };
}
