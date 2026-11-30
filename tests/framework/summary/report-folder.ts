import { readFile, readdir, stat } from 'node:fs/promises';
import { dirname, relative, resolve, sep } from 'node:path';
import { linkTargetsOf } from './markdown-reader';

/**
 * Reads a written report back from the disk, so a self-test checks the files that a reader gets.
 */

/** The result of following every link of every page of a report. */
export interface CheckedLinks {
  /** How many links were followed. A check of `broken` alone would pass on a report without links. */
  readonly followed: number;
  /** The links that lead to no file, as `page -> target`. */
  readonly broken: readonly string[];
}

/** Every file of a folder and of the folders inside it, as sorted paths with `/`. A missing folder has no files. */
export async function filesIn(folder: string): Promise<string[]> {
  const entries = await readdir(folder, { recursive: true, withFileTypes: true }).catch(() => []);
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => relative(folder, resolve(entry.parentPath, entry.name)).split(sep).join('/'))
    .sort();
}

/**
 * Follows every link and every picture of every Markdown page of a report, the way a browser does.
 * A link starts at the folder of its page. A link is written as a URL, so `%20` is a space.
 */
export async function followLinks(folder: string): Promise<CheckedLinks> {
  const broken: string[] = [];
  let followed = 0;
  for (const page of (await filesIn(folder)).filter((file) => file.endsWith('.md'))) {
    const pagePath = resolve(folder, page);
    for (const target of linkTargetsOf(await readFile(pagePath, 'utf8'))) {
      followed += 1;
      const isFile = await stat(resolve(dirname(pagePath), decodeURI(target))).then(
        (found) => found.isFile(),
        () => false,
      );
      if (!isFile) {
        broken.push(`${page} -> ${target}`);
      }
    }
  }
  return { followed, broken };
}
