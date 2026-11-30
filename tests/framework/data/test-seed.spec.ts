import { expect, test } from '@playwright/test';
import { seedForTest } from '../../../src/framework/data/test-seed';

const RUN_SEED = 20261128;

/** Names of many kinds: short, long, with other alphabets and with signs outside the basic plane of Unicode. */
const TEST_NAMES: readonly string[] = [
  '',
  'a',
  'contact-form.spec.ts > Contact form > CF-01 A valid request is ready to send',
  'Δοκιμή με ελληνικά γράμματα',
  'A name with an emoji 🚀 and a tab\t',
  'x'.repeat(5_000),
];

function isUnsigned32BitInteger(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= 0xffff_ffff;
}

test.describe('seedForTest', () => {
  test('gives the same number for the same run seed and the same test name', () => {
    expect(seedForTest(RUN_SEED, 'Contact form > sends nothing')).toBe(seedForTest(RUN_SEED, 'Contact form > sends nothing'));
  });

  test('gives another number to a test with another name', () => {
    expect(seedForTest(RUN_SEED, 'Contact form > test 1')).not.toBe(seedForTest(RUN_SEED, 'Contact form > test 2'));
  });

  test('gives another number to the same test in a run with another seed', () => {
    expect(seedForTest(RUN_SEED, 'Contact form > test 1')).not.toBe(seedForTest(RUN_SEED + 1, 'Contact form > test 1'));
  });

  test('gives 200 different numbers to 200 tests of one run', () => {
    const seeds = Array.from({ length: 200 }, (_unused, index) => seedForTest(RUN_SEED, `Leadership > test ${String(index)}`));

    expect(new Set(seeds).size).toBe(200);
  });

  test('always gives a whole number from 0 to 4294967295, the range of an unsigned 32-bit integer', () => {
    const seeds = TEST_NAMES.flatMap((name) => [seedForTest(0, name), seedForTest(RUN_SEED, name), seedForTest(-1, name)]);

    expect(seeds.filter((seed) => !isUnsigned32BitInteger(seed))).toEqual([]);
  });

  // The two numbers come from another FNV-1a program, which was first checked with the published values of the hash.
  // They hold the promise "the same data on every machine": a changed algorithm changes the data of every test.
  test('gives the FNV-1a hash of the text "<run seed>:<test name>"', () => {
    expect(seedForTest(1, 'a')).toBe(874805705);
    expect(seedForTest(RUN_SEED, 'Contact form > sends nothing')).toBe(1019407577);
  });
});
