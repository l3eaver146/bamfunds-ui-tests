/**
 * The names that connect the two halves of the reporting.
 *
 * `TestReport` and the fixtures work inside a test, in a worker process. They put files, tags and
 * annotations into the test result. `SummaryReporter` works in the main process and reads them from there.
 * The two halves share no objects, only the names in this file.
 */

/** The name of the attachment that holds the text log of a test. */
export const TEST_LOG_ATTACHMENT = 'test-log.txt';

/** The content type of a step screenshot. */
export const STEP_SCREENSHOT_TYPE = 'image/jpeg';

/** The types of the annotations that a test can have. */
export const ANNOTATION = { id: 'id', owner: 'owner', requirement: 'requirement', dataSeed: 'data-seed' } as const;

/** The tags of the two groups that every scenario has. Any other tag is the area of the product. */
export const SUITE_TAGS: readonly string[] = ['@smoke', '@regression'];
export const SEVERITY_TAGS: readonly string[] = ['@critical', '@high', '@medium', '@low'];

/** The name of the screenshot attachment of a step, for example `03 Submit the form.jpg`. */
export function stepScreenshotName(stepNumber: number, stepTitle: string): string {
  return `${String(stepNumber).padStart(2, '0')} ${stepTitle}.jpg`;
}
