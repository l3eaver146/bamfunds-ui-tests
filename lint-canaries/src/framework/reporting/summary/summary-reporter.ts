import type { Reporter } from '@playwright/test/reporter';

// The file with the allowed default export has its own list of forbidden syntax.
// So it repeats the rules for every TypeScript file. One line for one rule.
enum Outcome { // expect-lint: no-restricted-syntax
  Done = 'done',
}

let runs = 0; // expect-lint: no-restricted-syntax

/**
 * Canary of the one exception in src/: Playwright loads a reporter by its default export.
 * The file has the same path as the real reporter, so it gets the same rule block.
 * The line with `export default` has no marker.
 */
export default class SummaryReporter implements Reporter {
  static created = 0; // expect-lint: no-restricted-syntax

  static { // expect-lint: no-restricted-syntax
    SummaryReporter.created = 1;
  }

  // The keyword `public` on a constructor parameter.
  constructor(public label: string) {} // expect-lint: no-restricted-syntax

  async onEnd(): Promise<void> {
    runs += 1;
    await import('node:os'); // expect-lint: no-restricted-syntax
    process.stdout.write(`${Outcome.Done} ${String(runs)}`);
  }
}
