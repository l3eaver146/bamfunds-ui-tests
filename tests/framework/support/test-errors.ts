import { stripVTControlCharacters } from 'node:util';
import type { TestInfo } from '@playwright/test';

/**
 * The messages of the errors that a test has got so far, without the colour codes of the terminal.
 * Playwright puts the kind of the error before its text, for example `Error: The shop is closed`.
 */
export function errorMessages(testInfo: TestInfo): readonly string[] {
  return testInfo.errors.map((error) => stripVTControlCharacters(error.message ?? ''));
}
