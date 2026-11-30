import { join, resolve } from 'node:path';
import { expect, test } from '@playwright/test';
import { makeAnnotationPathsRelative, type TestAnnotation } from '../../../src/framework/reporting/annotation-paths';

/** A full path of a made-up folder of tests. `resolve` makes it right for the system that runs the test. */
const TESTS_FOLDER = resolve('made-up-home', 'made-up-project', 'tests');

test.describe('makeAnnotationPathsRelative', () => {
  /** The line and the column stay: only the file changes. */
  test('changes a full path to a path from the folder of the tests, with "/" between the parts', () => {
    const annotations: TestAnnotation[] = [
      {
        type: 'id',
        description: 'CF-01',
        location: { file: join(TESTS_FOLDER, 'site', 'contact-form', 'form.spec.ts'), line: 12, column: 5 },
      },
    ];

    makeAnnotationPathsRelative(annotations, TESTS_FOLDER);

    expect(annotations).toEqual([
      { type: 'id', description: 'CF-01', location: { file: 'site/contact-form/form.spec.ts', line: 12, column: 5 } },
    ]);
  });

  test('keeps an annotation that has no place, for example one that a fixture adds', () => {
    const annotations: TestAnnotation[] = [{ type: 'data-seed', description: 'run seed 1, test seed 2' }];

    makeAnnotationPathsRelative(annotations, TESTS_FOLDER);

    expect(annotations).toEqual([{ type: 'data-seed', description: 'run seed 1, test seed 2' }]);
  });

  test('changes nothing when it is called a second time', () => {
    const annotations: TestAnnotation[] = [
      { type: 'owner', description: 'QA', location: { file: join(TESTS_FOLDER, 'home.spec.ts'), line: 3, column: 1 } },
    ];

    makeAnnotationPathsRelative(annotations, TESTS_FOLDER);
    makeAnnotationPathsRelative(annotations, TESTS_FOLDER);

    expect(annotations.map((annotation) => annotation.location?.file)).toEqual(['home.spec.ts']);
  });
});
