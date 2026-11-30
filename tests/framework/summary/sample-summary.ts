import type { RunSummary, TestSummary } from '../../../src/framework/reporting/summary/run-summary';

/**
 * A hand-made summary for the checks of the renderer and of the writer.
 * A self-test changes only the fields that matter for its check.
 */

/** A passed scenario with every fact filled in. */
export function sampleTest(changes: Partial<TestSummary> = {}): TestSummary {
  return {
    key: 'chromium-CF-01',
    id: 'CF-01',
    groups: [],
    title: 'CF-01 Send a message',
    project: 'chromium',
    file: 'site/contact.spec.ts',
    line: 12,
    suite: 'smoke',
    severity: 'critical',
    areas: ['contact-form'],
    owner: 'QA team',
    requirement: 'Task, point 3',
    annotations: [],
    status: 'passed',
    durationMs: 1_234,
    retries: 0,
    errors: [],
    steps: [],
    logWarnings: 0,
    logErrors: 0,
    ...changes,
  };
}

/** A passed run of the given tests on one project. */
export function sampleRun(tests: readonly TestSummary[], changes: Partial<RunSummary> = {}): RunSummary {
  return {
    status: 'passed',
    startedAt: '2026-11-28T14:13:38.123Z',
    durationMs: 65_000,
    facts: { playwright: '1.65.1', node: 'v22.13.0', os: 'linux 6.8.0 (x64)', workers: 2, projects: ['chromium'] },
    totals: { total: tests.length, passed: tests.length, failed: 0, flaky: 0, skipped: 0 },
    errors: [],
    tests,
    ...changes,
  };
}
