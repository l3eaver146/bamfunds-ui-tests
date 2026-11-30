import { expect, test } from '@playwright/test';
import { TestKeys, fileSafe } from '../../../src/framework/reporting/summary/test-keys';

/** A text and the file name that must come out of it. */
const FILE_SAFE_TEXTS: ReadonlyMap<string, string> = new Map([
  ['CF-01', 'CF-01'],
  ['snake_case', 'snake_case'],
  ['Choose a | b / c?', 'Choose-a-b-c'],
  ['  spaces around  ', 'spaces-around'],
  ['..\\..\\secret', 'secret'],
  ['Έλεγχος φόρμας', ''],
  ['x'.repeat(100), 'x'.repeat(60)],
]);

test.describe('fileSafe', () => {
  for (const [text, fileName] of FILE_SAFE_TEXTS) {
    test(`turns "${text}" into "${fileName}"`, () => {
      expect(fileSafe(text)).toBe(fileName);
    });
  }
});

test.describe('TestKeys', () => {
  test('makes a key from the project and the name', () => {
    expect(new TestKeys().next('Mobile Chrome', 'CF-01')).toBe('Mobile-Chrome-CF-01');
  });

  test('gives the same name a number from the second time on', () => {
    const keys = new TestKeys();

    expect([keys.next('chromium', 'CF-01'), keys.next('chromium', 'CF-01'), keys.next('chromium', 'CF-01')]).toEqual([
      'chromium-CF-01',
      'chromium-CF-01-2',
      'chromium-CF-01-3',
    ]);
  });

  test('keeps the same name in two projects apart', () => {
    const keys = new TestKeys();

    expect([keys.next('chromium', 'CF-01'), keys.next('firefox', 'CF-01')]).toEqual(['chromium-CF-01', 'firefox-CF-01']);
  });

  /** Windows and macOS would write `Login.md` and `login.md` into one file. */
  test('gives different keys to names that differ only in the case of letters', () => {
    const keys = new TestKeys();

    expect([keys.next('chromium', 'Login'), keys.next('chromium', 'login')]).toEqual(['chromium-Login', 'chromium-login-2']);
  });

  test('does not give out a numbered key that a real name has already taken', () => {
    const keys = new TestKeys();

    const given = [keys.next('chromium', 'CF'), keys.next('chromium', 'CF-2'), keys.next('chromium', 'CF')];

    expect(given).toEqual(['chromium-CF', 'chromium-CF-2', 'chromium-CF-3']);
  });

  test('gives different keys to names that become the same file name', () => {
    const keys = new TestKeys();

    expect([keys.next('chromium', 'a/b'), keys.next('chromium', 'a?b')]).toEqual(['chromium-a-b', 'chromium-a-b-2']);
  });

  test('falls back to the project, and then to the word "test", when a name has no latin letters', () => {
    const keys = new TestKeys();

    const given = [keys.next('chromium', 'Έλεγχος'), keys.next('', 'Έλεγχος'), keys.next('', '')];

    expect(given).toEqual(['chromium', 'test', 'test-2']);
  });
});
