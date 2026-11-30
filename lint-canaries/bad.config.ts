import { defineConfig, type Page, type Route } from '@playwright/test';
// A config file may import the framework folder ('./src/framework'), but not a file inside it.
import './src/framework/clean-control'; // expect-lint: no-restricted-imports

// A config file has its own list of forbidden syntax: the same list without the rule about default exports.
// So it repeats the rules for every TypeScript file. One line for one rule.
enum RunMode { // expect-lint: no-restricted-syntax
  Local = 'local',
}

let loads = 0; // expect-lint: no-restricted-syntax

export class RunCounter {
  static total = 0; // expect-lint: no-restricted-syntax

  static { // expect-lint: no-restricted-syntax
    RunCounter.total = 1;
  }

  // The keyword `public` on a constructor parameter.
  constructor(public label: string) {} // expect-lint: no-restricted-syntax

  readonly mode = RunMode.Local;
}

export function countLoad(): number {
  loads += 1;
  return loads;
}

export async function loadLater(): Promise<unknown> {
  return import('node:os'); // expect-lint: no-restricted-syntax
}

// A config file is outside the framework, so the network rules work in it too. One line for one rule.
export async function openNetwork(page: Page, route: Route): Promise<void> {
  await page.unrouteAll(); // expect-lint: no-restricted-syntax
  await route.continue(); // expect-lint: no-restricted-syntax
  await page.request.post('/canary'); // expect-lint: no-restricted-syntax
}

// No marker on the last line: a config file may have a default export.
export default defineConfig({ metadata: { mode: RunMode.Local } });
