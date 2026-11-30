/** A long name makes a long path, and Windows has a limit for the length of a path. */
const MAX_PART_LENGTH = 60;

/** Makes a text safe as a file name on every system and as a link: latin letters, digits, `-` and `_` only. */
export function fileSafe(text: string): string {
  return text
    .replaceAll(/[^A-Za-z0-9_-]+/g, '-')
    .slice(0, MAX_PART_LENGTH)
    .replaceAll(/^-+|-+$/g, '');
}

/**
 * Gives every test of one run its own key: the project and the name of the test in a file-safe form.
 *
 * Two tests can ask for the same key: the same id in one project, a run with `--repeat-each`,
 * or two titles that differ only in signs. The second one gets `-2`, the third `-3`.
 * Keys are compared without case, because the file systems of Windows and macOS do not see the case of letters.
 */
export class TestKeys {
  private readonly taken = new Set<string>();
  /** The last number that was tried for a key. The search goes on from it, so many equal names cost no extra time. */
  private readonly lastNumber = new Map<string, number>();

  /** Returns a key that this object has not given before. `name` is the id of the test, or its title. */
  next(project: string, name: string): string {
    const parts = [fileSafe(project), fileSafe(name)].filter((part) => part !== '');
    const base = parts.length > 0 ? parts.join('-') : 'test';
    const lowerBase = base.toLowerCase();

    let number = this.lastNumber.get(lowerBase) ?? 0;
    let key: string;
    do {
      number += 1;
      key = number === 1 ? base : `${base}-${String(number)}`;
    } while (this.taken.has(key.toLowerCase()));

    this.lastNumber.set(lowerBase, number);
    this.taken.add(key.toLowerCase());
    return key;
  }
}
