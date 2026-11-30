import type { ScenarioCard } from '@framework';

/**
 * Clean canary: test data next to a spec.
 * A data file of the tests may take the types of a scenario card from the framework, and nothing else from it.
 */
export const CLEAN_CARD: ScenarioCard = {
  id: 'CN-01',
  title: 'A canary test calls only step classes',
  suite: 'smoke',
  severity: 'low',
  area: 'lint-canaries',
  owner: 'nobody',
  requirement: 'eslint.config.mjs',
};
