// The rules for every TypeScript file. One line for one rule.

// `Locator` is used only as a type, so it must be an `import type`.
import { Locator } from '@playwright/test'; // expect-lint: @typescript-eslint/consistent-type-imports

// A type that is written as `import('…')` is an import that the layer rules cannot see.
export type AnyPage = import('@playwright/test').Page; // expect-lint: @typescript-eslint/consistent-type-imports

// An enum instead of a union of strings.
export enum Colour { // expect-lint: no-restricted-syntax
  Red = 'red',
}

// `let` at the top of a file: all the tests of a worker share the value. With `export` it is the same mistake.
let calls = 0; // expect-lint: no-restricted-syntax
export let lastCall = ''; // expect-lint: no-restricted-syntax

export class BadTypescript {
  // Static members: a field, an accessor, a block and a method.
  static created = 0; // expect-lint: no-restricted-syntax
  static accessor latest = ''; // expect-lint: no-restricted-syntax

  static { // expect-lint: no-restricted-syntax
    BadTypescript.created = 1;
  }

  // A private field that nothing changes after the constructor must be `readonly`.
  private label = 'canary'; // expect-lint: @typescript-eslint/prefer-readonly

  // The keyword `public` on a constructor parameter. The rule about the keyword finds it on a `readonly` field
  // and lets it stay on a field that can change. A selector of the config finds the second case: one message for each.
  constructor(
    private readonly locator: Locator,
    public readonly kind: string, // expect-lint: @typescript-eslint/explicit-member-accessibility
    public owner: string, // expect-lint: no-restricted-syntax
  ) {}

  static describe(): string { // expect-lint: no-restricted-syntax
    return 'a static method';
  }

  // The keyword `public` is noise.
  public name(): string { // expect-lint: @typescript-eslint/explicit-member-accessibility
    return this.label;
  }

  // A public method without a return type.
  text() { // expect-lint: @typescript-eslint/explicit-module-boundary-types
    return this.locator.innerText();
  }

  // A promise that nobody waits for.
  click(): void {
    this.locator.click(); // expect-lint: @typescript-eslint/no-floating-promises
  }

  // `forEach` waits for no callback: the method ends before any click is done.
  clickEach(locators: Locator[]): void {
    locators.forEach(async (locator) => { // expect-lint: @typescript-eslint/no-misused-promises
      await locator.click();
    });
  }
}

// An exported function without a return type.
export function double(value: number) { // expect-lint: @typescript-eslint/explicit-module-boundary-types
  return value * 2;
}

// `any` switches the type check off.
export function count(values: any[]): number { // expect-lint: @typescript-eslint/no-explicit-any
  return values.length;
}

// `!` hides a possible `undefined` from the compiler.
export function first(values: string[]): string {
  return values[0]!; // expect-lint: @typescript-eslint/no-non-null-assertion
}

// The two presets of typescript-eslint. Each of the next two lines breaks a rule that only one preset has:
// first the strict one, then the stylistic one. So a marker fails when the config loses a preset.
export function isText(value: string): boolean {
  return value !== undefined; // expect-lint: @typescript-eslint/no-unnecessary-condition
}

export type Pair = { left: string }; // expect-lint: @typescript-eslint/consistent-type-definitions

// An empty pattern that is not the first parameter of a fixture.
export function readNothing(source: Record<string, string>): void {
  const {} = source; // expect-lint: no-empty-pattern
}

export function countCall(): number {
  calls += 1;
  lastCall = String(calls);
  return calls;
}

// `import()` loads a file that the import rules of the layers do not see.
export async function loadLater(): Promise<unknown> {
  return import('node:os'); // expect-lint: no-restricted-syntax
}

export default BadTypescript; // expect-lint: no-restricted-syntax
