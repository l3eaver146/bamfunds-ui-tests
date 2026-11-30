import { posix } from 'node:path';
import { TEST_LOG_ATTACHMENT } from '../report-contract';

/**
 * The names of the files in the report folder.
 *
 *   summary.md               the page to start from
 *   summary.json             the same data for a program
 *   tests/<key>.md           the page of one test
 *   tests/<key>/01.jpg       the screenshot of step 1
 *   tests/<key>/test-log.txt the text log
 *
 * The collector, the renderer and the writer take the names from here, so a link always points to a written file.
 * Every path starts at the report folder and uses `/`: the same text is a path in `summary.json` and a link in Markdown.
 */

/** The page to start from. GitHub shows a Markdown file as a page, so a link to it opens the report. */
export const SUMMARY_PAGE = 'summary.md';

/** The data of the run for a program. It is also the mark that the folder belongs to the report (see `SummaryWriter`). */
export const SUMMARY_DATA = 'summary.json';

/** One folder for everything about single tests, so the two start files are easy to find. */
export const TESTS_FOLDER = 'tests';

/** The page of one test. `key` is the unique name that `TestKeys` gave to the test. */
export function testPagePath(key: string): string {
  return `${TESTS_FOLDER}/${key}.md`;
}

/** The picture of a step. Two digits, so a file manager shows step 2 before step 10. */
export function stepScreenshotPath(key: string, stepNumber: number): string {
  return `${TESTS_FOLDER}/${key}/${String(stepNumber).padStart(2, '0')}.jpg`;
}

/** The text log of a test. It keeps the name that it has in the HTML report of Playwright. */
export function testLogPath(key: string): string {
  return `${TESTS_FOLDER}/${key}/${TEST_LOG_ATTACHMENT}`;
}

/** The link from one page of the report to another file of the report. It is relative, so the folder can be moved. */
export function linkBetween(fromPage: string, toFile: string): string {
  return posix.relative(posix.dirname(fromPage), toFile);
}
