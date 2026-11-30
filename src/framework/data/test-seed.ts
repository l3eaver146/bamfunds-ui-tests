/**
 * Makes the seed of the random data for one test.
 *
 * Every test gets its own number from a hash of its name, so two tests get different data in practice.
 * A repeat of the same test gets the same data on purpose, so a failure can be repeated with the same seed.
 * The number depends only on the seed of the run and on the name of the test:
 * the same run seed gives the same data to the same test on every machine and with any number of workers.
 *
 * The algorithm is FNV-1a, a short and well-known hash of a text into 32 bits.
 * `Math.imul` multiplies as 32-bit integers, and `>>> 0` keeps the result positive.
 */
export function seedForTest(runSeed: number, testName: string): number {
  let hash = 0x811c9dc5;
  for (const character of `${String(runSeed)}:${testName}`) {
    hash ^= character.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash;
}
