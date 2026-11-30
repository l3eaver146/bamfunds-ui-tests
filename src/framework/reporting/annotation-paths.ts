import { isAbsolute, relative, sep } from 'node:path';
import type { TestInfo } from '@playwright/test';

/** One annotation of a test, in the form that Playwright keeps. */
export type TestAnnotation = TestInfo['annotations'][number];

/**
 * Changes the full path of the spec file in every annotation to a path from the folder of the tests.
 *
 * Why: Playwright stores where an annotation was written, with the full path of the file.
 * The HTML report keeps this path as it is (seen with Playwright 1.65), so a report that is saved
 * in the repository would show a folder of the computer that made it, with the name of its user.
 * Every other path in the report already starts at the folder of the tests (`rootDir` in Playwright);
 * after this call the annotations do too.
 *
 * An annotation without a place, or with a path that is already relative, stays as it is.
 * So a second call changes nothing. The new path has "/" on every system, as the report has, also on Windows.
 */
export function makeAnnotationPathsRelative(annotations: readonly TestAnnotation[], rootDir: string): void {
  for (const annotation of annotations) {
    const place = annotation.location;
    if (place !== undefined && isAbsolute(place.file)) {
      place.file = relative(rootDir, place.file).split(sep).join('/');
    }
  }
}
