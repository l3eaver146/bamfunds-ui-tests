#!/usr/bin/env node
// @ts-check
//
// Saves the report of the last test run into the repository.
//
//   node scripts/save-report.mjs                   copies test-report/ to docs/test-report/
//   node scripts/save-report.mjs --allow-failed    also saves the report of a run that did not pass
//   node scripts/save-report.mjs --from <folder> --to <folder>
//
// Why: git ignores `test-report/`, because every run writes it again. A reader of the repository still
// wants to see a real report without running anything. So the report of one green run is kept in
// `docs/test-report/`, and this script is the only thing that writes there.
//
// Safety rules:
// - Only a run with the status "passed" is saved, so a red report never gets into the repository by accident.
// - Inside the target folder the script owns two folders, `html` and `summary`. It touches nothing else.
// - It deletes an old folder only when the folder holds its marker file. A wrong `--to` cannot remove other files.
// - Every check runs before the first change on the disk. A refusal leaves the old saved report as it was.
//
// The script needs only Node.js, no packages. The same code works on Windows, macOS and Linux.

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

/**
 * One part of a report.
 * `marker` is a file that is always in the folder. It proves that a folder is this part
 * and not something else with the same name. `startPage` is the file that a reader opens first.
 *
 * @typedef {{ readonly folder: string, readonly marker: string, readonly startPage: string }} ReportPart
 */

/**
 * The command line after it was read. `source` and `target` are full paths.
 *
 * @typedef {{ readonly source: string, readonly target: string, readonly allowFailed: boolean, readonly help: boolean }} Options
 */

/**
 * What was copied for one part. The script prints one line from it.
 *
 * @typedef {{ readonly folder: string, readonly startPage: string, readonly files: number, readonly bytes: number }} SavedPart
 */

/** The folder of the project: one level above `scripts/`. So the script works from any current folder. */
const PROJECT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** @type {ReportPart} The Playwright HTML report. */
const HTML_REPORT = { folder: 'html', marker: 'index.html', startPage: 'index.html' };

/** @type {ReportPart} The summary of the run. `summary.json` says how the run ended. */
const SUMMARY = { folder: 'summary', marker: 'summary.json', startPage: 'summary.md' };

/** @type {readonly ReportPart[]} */
const PARTS = [HTML_REPORT, SUMMARY];

/** The status of a run where every test passed. */
const PASSED = 'passed';

/** The help text. It is also shown after a wrong option. */
const USAGE = `Usage: node scripts/save-report.mjs [--allow-failed] [--from <folder>] [--to <folder>]

  --allow-failed   save the report also when the run did not pass
  --from <folder>  the report of the last run (default: test-report)
  --to <folder>    where to keep the copy (default: docs/test-report)
  -h, --help       show this text`;

/** A reason not to save the report. It is an expected end of the script, so it is shown without a stack trace. */
class ReportNotSaved extends Error {}

/**
 * Reads the command line. An unknown option is an error: a typo in `--allow-failed` must not pass in silence.
 * The two folders come back as full paths. A relative path starts at the current folder, like in any command.
 *
 * @param {string[]} args
 * @returns {Options}
 */
function readOptions(args) {
  try {
    const { values } = parseArgs({
      args,
      options: {
        'allow-failed': { type: 'boolean', default: false },
        from: { type: 'string', default: join(PROJECT_ROOT, 'test-report') },
        to: { type: 'string', default: join(PROJECT_ROOT, 'docs', 'test-report') },
        help: { type: 'boolean', short: 'h', default: false },
      },
    });
    return { source: resolve(values.from), target: resolve(values.to), allowFailed: values['allow-failed'], help: values.help };
  } catch (error) {
    throw new ReportNotSaved(`${error instanceof Error ? error.message : String(error)}\n\n${USAGE}`);
  }
}

/**
 * Reads how the last run ended from `summary/summary.json`.
 * The file comes from outside the script, so the field is checked before it is used.
 *
 * @param {string} source
 * @returns {string} for example `passed` or `failed`
 */
function readRunStatus(source) {
  const file = join(source, SUMMARY.folder, SUMMARY.marker);
  if (!existsSync(file)) {
    throw new ReportNotSaved(`${shown(file)} is missing. Run the tests first: the summary reporter writes this file when a run ends.`);
  }
  /** @type {unknown} */
  let summary;
  try {
    summary = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    throw new ReportNotSaved(`${shown(file)} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
  const status = typeof summary === 'object' && summary !== null && 'status' in summary ? summary.status : undefined;
  if (typeof status !== 'string') {
    throw new ReportNotSaved(`${shown(file)} has no "status" field, so nobody knows how the run ended.`);
  }
  return status;
}

/**
 * Refuses a run that did not pass. `--allow-failed` switches this check off.
 *
 * @param {string} status
 * @param {boolean} allowFailed
 * @returns {void}
 */
function checkRunPassed(status, allowFailed) {
  if (status !== PASSED && !allowFailed) {
    throw new ReportNotSaved(
      `The status of the last run is "${status}", and only a "${PASSED}" run is saved. ` +
        'Fix the run, or add --allow-failed to save this report on purpose.',
    );
  }
}

/**
 * Refuses a report with a missing part, for example after a run that had no HTML reporter.
 *
 * @param {string} source
 * @returns {void}
 */
function checkReportIsComplete(source) {
  for (const part of PARTS) {
    for (const name of new Set([part.marker, part.startPage])) {
      const file = join(source, part.folder, name);
      if (!existsSync(file)) {
        throw new ReportNotSaved(`${shown(file)} is missing, so the report of the last run is not complete. Run the tests again.`);
      }
    }
  }
}

/**
 * Refuses a target that is the source, is inside it or holds it. Deleting the old copy would delete the report itself.
 *
 * @param {string} source
 * @param {string} target
 * @returns {void}
 */
function checkFoldersAreApart(source, target) {
  if (isInside(source, target) || isInside(target, source)) {
    throw new ReportNotSaved(`The folders ${shown(source)} and ${shown(target)} overlap. Choose a target outside the report of the run.`);
  }
}

/**
 * Refuses to delete a folder that this script did not write.
 * A saved part always holds its marker file. A folder with the same name and no marker is something else.
 *
 * @param {string} target
 * @returns {void}
 */
function checkOldPartsAreOurs(target) {
  for (const part of PARTS) {
    const folder = join(target, part.folder);
    if (existsSync(folder) && !existsSync(join(folder, part.marker))) {
      throw new ReportNotSaved(
        `${shown(folder)} exists, but it has no ${part.marker}, so it is not a saved report. ` +
          'The script does not delete it. Choose another target or remove the folder by hand.',
      );
    }
  }
}

/**
 * Puts a fresh copy of one part into the target. The old copy goes away first, so no old file stays.
 *
 * @param {string} source
 * @param {string} target
 * @param {ReportPart} part
 * @returns {SavedPart}
 */
function replacePart(source, target, part) {
  const from = join(source, part.folder);
  const to = join(target, part.folder);
  rmSync(to, { recursive: true, force: true });
  mkdirSync(target, { recursive: true });
  cpSync(from, to, { recursive: true });
  return { folder: part.folder, startPage: join(to, part.startPage), ...measureFolder(to) };
}

/**
 * Counts the files of a folder and their size, with all folders inside it.
 *
 * @param {string} folder
 * @returns {{ files: number, bytes: number }}
 */
function measureFolder(folder) {
  let files = 0;
  let bytes = 0;
  for (const entry of readdirSync(folder, { recursive: true, withFileTypes: true })) {
    if (entry.isFile()) {
      files += 1;
      bytes += statSync(join(entry.parentPath, entry.name)).size;
    }
  }
  return { files, bytes };
}

/**
 * Says if `inner` is the folder `outer` itself or a folder somewhere inside it.
 * A path that starts with `..` leads out of `outer`. On Windows a path to another drive stays absolute.
 *
 * @param {string} outer
 * @param {string} inner
 * @returns {boolean}
 */
function isInside(outer, inner) {
  const path = relative(outer, inner);
  return path.split(sep)[0] !== '..' && !isAbsolute(path);
}

/**
 * A path for a message: from the current folder when the path is inside it, the full path otherwise.
 *
 * @param {string} path
 * @returns {string}
 */
function shown(path) {
  return isInside(process.cwd(), path) ? relative(process.cwd(), path) || '.' : path;
}

/**
 * A size for people: `512 B`, `81.4 kB`, `1.2 MB`.
 * The number is rounded before the unit is chosen, so 999 990 bytes is `1.0 MB` and never `1000.0 kB`.
 *
 * @param {number} bytes
 * @returns {string}
 */
function formatSize(bytes) {
  if (bytes < 1_000) {
    return `${String(bytes)} B`;
  }
  const tenthsOfKilobyte = Math.round(bytes / 100);
  return tenthsOfKilobyte < 10_000 ? `${(tenthsOfKilobyte / 10).toFixed(1)} kB` : `${(bytes / 1_000_000).toFixed(1)} MB`;
}

/**
 * Prints what was copied: the two folders, one line per part with its size and start page, and the total.
 *
 * @param {Options} options
 * @param {string} status
 * @param {readonly SavedPart[]} saved
 * @returns {void}
 */
function printResult(options, status, saved) {
  console.log(`Saved the report of the last run. Status of the run: ${status}.`);
  if (status !== PASSED) {
    console.log('Warning: the run did not pass. The report is saved because of --allow-failed.');
  }
  console.log(`  from     ${shown(options.source)}`);
  console.log(`  to       ${shown(options.target)}`);
  for (const part of saved) {
    console.log(`  ${part.folder.padEnd(8)} ${sizeLine(part.files, part.bytes)}, start page ${shown(part.startPage)}`);
  }
  const files = saved.reduce((sum, part) => sum + part.files, 0);
  const bytes = saved.reduce((sum, part) => sum + part.bytes, 0);
  console.log(`  ${'total'.padEnd(8)} ${sizeLine(files, bytes)}`);
}

/**
 * @param {number} files
 * @param {number} bytes
 * @returns {string} for example `36 file(s), 45.6 kB`
 */
function sizeLine(files, bytes) {
  return `${String(files)} file(s), ${formatSize(bytes)}`;
}

/**
 * The whole script in order: read the options, run every check, and only then change the disk.
 *
 * @param {string[]} args the command line without `node` and the name of the script
 * @returns {void}
 */
function main(args) {
  const options = readOptions(args);
  if (options.help) {
    console.log(USAGE);
    return;
  }

  const status = readRunStatus(options.source);
  checkRunPassed(status, options.allowFailed);
  checkReportIsComplete(options.source);
  checkFoldersAreApart(options.source, options.target);
  checkOldPartsAreOurs(options.target);

  const saved = PARTS.map((part) => replacePart(options.source, options.target, part));
  printResult(options, status, saved);
}

try {
  main(process.argv.slice(2));
} catch (error) {
  // An unexpected error (for example no right to write) goes up as it is, with its stack trace.
  if (!(error instanceof ReportNotSaved)) {
    throw error;
  }
  console.error(`The report was not saved. ${error.message}`);
  // `exitCode` (not `process.exit`) lets Node.js write the whole message before it stops.
  process.exitCode = 1;
}
