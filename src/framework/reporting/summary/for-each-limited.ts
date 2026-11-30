/**
 * Does `work` for every item, with no more than `limit` items in work at the same time.
 *
 * A big run has thousands of files to write. One by one is slow, and all at once opens too many files
 * (the system then answers with the error EMFILE). After the first error no new item starts. The items that are
 * in work finish, and then the first error is thrown: nothing runs in the background when this function ends.
 * All lanes take from one queue. JavaScript runs one piece of code at a time, so two lanes never get the same item.
 */
export async function forEachLimited<Item>(items: readonly Item[], limit: number, work: (item: Item) => Promise<void>): Promise<void> {
  const queue = items.values();
  const errors: unknown[] = [];

  const lane = async (): Promise<void> => {
    for (const item of queue) {
      if (errors.length > 0) {
        return;
      }
      try {
        await work(item);
      } catch (error) {
        errors.push(error);
      }
    }
  };

  await Promise.all(Array.from({ length: Math.max(1, limit) }, lane));
  if (errors.length > 0) {
    throw errors[0];
  }
}
