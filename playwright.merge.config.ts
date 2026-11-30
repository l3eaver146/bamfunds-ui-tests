import { defineConfig } from '@playwright/test';
import runConfig from './playwright.config';

/**
 * The config of `npx playwright merge-reports -c playwright.merge.config.ts <folder>`.
 *
 * In CI the tests run in shards, on several machines at the same time. Every shard writes only its raw
 * results (a "blob" zip file). `merge-reports` reads the blobs of all shards and builds the reports once.
 *
 * `merge-reports` does not run tests, so most settings mean nothing to it. The two that matter are below.
 * Both come from `playwright.config.ts`, so the two configs can never say different things.
 */
export default defineConfig({
  // The same reporters as in a local run: a sharded CI run gives the same HTML report and the same summary.
  reporter: runConfig.reporter,

  // A blob keeps the path of a test file from the test folder, and the machine of a shard is already gone.
  // `testDir` says where that folder is on this machine, so a report can show the source lines of a test.
  testDir: runConfig.testDir,
});
