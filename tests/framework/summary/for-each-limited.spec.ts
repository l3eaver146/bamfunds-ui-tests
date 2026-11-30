import { setImmediate as nextTurn } from 'node:timers/promises';
import { expect, test } from '@playwright/test';
import { forEachLimited } from '../../../src/framework/reporting/summary/for-each-limited';

const TEN_ITEMS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

/**
 * Counts how many pieces of work run at the same time.
 * The work gives the turn to the other lanes once, the way a real write to the disk does. It waits for no clock.
 */
class WorkCounter {
  private running = 0;
  private highest = 0;
  private readonly started: number[] = [];

  readonly work = async (item: number): Promise<void> => {
    this.started.push(item);
    this.running += 1;
    this.highest = Math.max(this.highest, this.running);
    await nextTurn();
    this.running -= 1;
  };

  /** The largest number of items that were in work at one moment. */
  peak(): number {
    return this.highest;
  }

  /** The items in the order their work began. */
  startedItems(): readonly number[] {
    return [...this.started];
  }
}

/** Work that counts every item and fails on one of them. */
function failingOn(badItem: number, counter: WorkCounter): (item: number) => Promise<void> {
  return async (item) => {
    await counter.work(item);
    if (item === badItem) {
      throw new Error(`Item ${String(badItem)} cannot be written.`);
    }
  };
}

test.describe('forEachLimited', () => {
  test('does the work for every item', async () => {
    const counter = new WorkCounter();

    await forEachLimited(TEN_ITEMS, 3, counter.work);

    expect([...counter.startedItems()].sort((first, second) => first - second)).toEqual(TEN_ITEMS);
  });

  /** Less than 3 would mean that the items go one by one. More than 3 would mean that the limit does not hold. */
  test('keeps as many items in work as the limit says, and never more', async () => {
    const counter = new WorkCounter();

    await forEachLimited(TEN_ITEMS, 3, counter.work);

    expect(counter.peak()).toBe(3);
  });

  test('does one item at a time when the limit is below 1', async () => {
    const counter = new WorkCounter();

    await forEachLimited(TEN_ITEMS, 0, counter.work);

    expect(counter.peak()).toBe(1);
    expect(counter.startedItems()).toEqual(TEN_ITEMS);
  });

  test('starts no work for an empty list', async () => {
    const counter = new WorkCounter();

    await forEachLimited([], 3, counter.work);

    expect(counter.startedItems()).toEqual([]);
  });

  /**
   * Item 4 was already in work in the second lane when item 3 failed. Items 5 to 10 never started,
   * and no lane is still running when the error comes: the list of started items is final.
   */
  test('throws the first error when the items in work have finished, and starts no new item', async () => {
    const counter = new WorkCounter();

    await expect(forEachLimited(TEN_ITEMS, 2, failingOn(3, counter))).rejects.toThrow('Item 3 cannot be written.');

    expect(counter.startedItems()).toEqual([1, 2, 3, 4]);
  });

  /** Items 1 and 2 are in work at the same time and both fail. Item 1 fails first. */
  test('throws the error of the item that failed first when two items fail', async () => {
    const counter = new WorkCounter();
    const alwaysFailing = async (item: number): Promise<void> => {
      await counter.work(item);
      throw new Error(`Item ${String(item)} cannot be written.`);
    };

    await expect(forEachLimited(TEN_ITEMS, 2, alwaysFailing)).rejects.toThrow('Item 1 cannot be written.');
    expect(counter.startedItems()).toEqual([1, 2]);
  });
});
