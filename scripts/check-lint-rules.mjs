#!/usr/bin/env node
// @ts-check
//
// Proves that the lint rules of this project fire.
//
//   node scripts/check-lint-rules.mjs
//
// Why: a lint rule can stop working and nobody sees it. A typo in a selector, a new version of a plugin,
// a later block of eslint.config.mjs that replaces a list: the rule is still in the config, `npm run lint`
// is still green, and the mistake that the rule was written for comes back. A green lint run on correct
// code proves nothing about the rules. So this script runs ESLint on code that is wrong on purpose.
//
// How:
// - The folder lint-canaries/ has the same layout as the project, so every rule block of the config
//   also covers its canaries. The normal lint run ignores the folder.
// - A line that breaks a rule ends with a marker: `// expect-lint: <rule id>`.
//   Two messages on one line are two ids with a comma between them.
// - A canary without markers is a clean canary. It is correct code of its layer and must get no message.
//
// The script fails (exit code 1) when:
//   1. a marker has no message of this rule on its line: the rule stopped firing;
//   2. a message has no marker: a rule fires on code that is correct;
//   3. a rule that eslint.config.mjs switches on by name fires in no canary;
//   4. a list of forbidden syntax or forbidden imports has a message that fires in no canary with this list.
//      A layer block of the config replaces the list of an earlier block, so every layer proves its whole list;
//   5. a canary gets other rules than a real file with the same path: a block of the config forgot the canaries;
//   6. a layer has no clean canary, or a file with the name `clean…` has a marker;
//   7. ESLint cannot read a canary, or a canary switches a rule off with an eslint-disable comment.
//
// What the script cannot know:
// - Which rules a layer SHOULD have. The script reads the config, so it accepts a list that somebody made shorter
//   together with its canary line. A code review must see such a change. Without the change of the canary,
//   the marker of the line fails (check 1).
// - If every name inside one selector works, for example every forbidden action in a list of 23.
//   The canaries have one line for one name, and check 1 keeps these lines honest. Nothing demands a line for a new name.
//
// The script needs only the packages of the project. It opens no browser and makes no network request.

import { readFileSync } from 'node:fs';
import { posix, relative, resolve, sep } from 'node:path';
import { ESLint } from 'eslint';
import { CANARY_ROOT, NAMED_RULES } from '../eslint.config.mjs';

/** The text that starts a marker. The rule ids come after it, to the end of the line. */
const MARKER = /\/\/ expect-lint: (.+)$/u;

/** The canaries: TypeScript for the layers, plain JavaScript for the scripts. */
const CANARY_FILES = [`${CANARY_ROOT}/**/*.ts`, `${CANARY_ROOT}/**/*.mjs`];

/**
 * The folders that have their own rules. Each of them needs a clean canary.
 * A new layer needs a block in eslint.config.mjs, canaries in lint-canaries/ and a line here.
 */
const LAYERS = [
  'scripts',
  'src/framework',
  'tests/framework',
  'src/site/pages',
  'src/site/components',
  'src/site/steps',
  'tests/site',
  'tests/site-data',
];

/** The rules whose messages are written in eslint.config.mjs. Each message is one architecture rule. */
const RULES_WITH_OWN_MESSAGES = ['no-restricted-syntax', 'no-restricted-imports'];

/**
 * One lint message or one marker: a rule and the line where it is.
 * @typedef {{ line: number, ruleId: string, text: string }} Finding
 */

/**
 * One canary file after the comparison.
 * @typedef {object} CanaryReport
 * @property {string} file The path inside lint-canaries/, with forward slashes.
 * @property {string} filePath The full path on the disk.
 * @property {Finding[]} markers What the file expects.
 * @property {Finding[]} messages What ESLint said.
 * @property {string[]} problems The differences, ready to print. Empty when the file is fine.
 */

/**
 * One list of forbidden syntax or forbidden imports, as the canaries of a layer get it.
 * @typedef {object} RestrictionList
 * @property {string} ruleId
 * @property {{ message: string, source: string }[]} restrictions The message of every restriction, and the restriction as text.
 * @property {string[]} files The canaries whose final config has exactly this list.
 */

/**
 * The result of one check over all the canaries.
 * @typedef {object} CheckResult
 * @property {string[]} problems What is wrong, ready to print. Empty when the check passed.
 * @property {string} summary One line for the end of the output.
 */

/**
 * Reads the markers of a canary.
 * @param {string} sourceText
 * @returns {Finding[]}
 */
function readMarkers(sourceText) {
  return sourceText.split(/\r?\n/u).flatMap((lineText, index) => {
    const marker = MARKER.exec(lineText);
    if (marker?.[1] === undefined) {
      return [];
    }
    const ruleIds = marker[1].split(',').map((ruleId) => ruleId.trim());
    return ruleIds.map((ruleId) => ({ line: index + 1, ruleId, text: '' }));
  });
}

/**
 * Compares the markers of one file with the messages of ESLint.
 * A line can have the same rule twice, so each marker is used for one message only.
 * A message without a rule id is a parse error or an unused eslint-disable comment.
 * @param {string} file
 * @param {ESLint.LintResult} result
 * @returns {CanaryReport}
 */
function compare(file, result) {
  const markers = readMarkers(readFileSync(result.filePath, 'utf8'));
  const messages = result.messages.map((message) => ({ line: message.line, ruleId: message.ruleId ?? '(no rule)', text: message.message }));
  const problems = [];

  const notFired = [...markers];
  for (const message of messages) {
    const index = notFired.findIndex((marker) => marker.line === message.line && marker.ruleId === message.ruleId);
    if (index === -1) {
      problems.push(`${file}:${String(message.line)}  a message without a marker: ${message.ruleId}: ${message.text}`);
    } else {
      notFired.splice(index, 1);
    }
  }
  for (const marker of notFired) {
    problems.push(`${file}:${String(marker.line)}  the marker expects ${marker.ruleId}, but the rule gave no message on this line`);
  }

  if (result.suppressedMessages.length > 0) {
    problems.push(`${file}  a canary must not switch rules off with an eslint-disable comment`);
  }
  if (posix.basename(file).startsWith('clean') && markers.length > 0) {
    problems.push(`${file}  a file with the name "clean…" must have no markers`);
  }
  return { file, filePath: result.filePath, markers, messages, problems };
}

/**
 * Returns the rules of the final config of one file. The file does not have to exist: ESLint looks only at its path.
 * @param {ESLint} eslint
 * @param {string} filePath
 * @returns {Promise<Record<string, unknown[]>>}
 */
async function rulesOf(eslint, filePath) {
  /** @type {{ rules?: Record<string, unknown[]> } | undefined} */
  const config = await eslint.calculateConfigForFile(filePath);
  return config?.rules ?? {};
}

/**
 * Collects the lists of forbidden syntax and forbidden imports from the final config of every canary.
 * Canaries with the same list are put together: they prove this list as one group.
 * The value of a rule is `[severity, ...options]`, and ESLint gives the severity as a number: 0 is "off".
 * A block that switches the rule off keeps the list of an earlier block, and such a list can prove nothing, so it is left out.
 * @param {ESLint} eslint
 * @param {CanaryReport[]} reports
 * @returns {Promise<RestrictionList[]>}
 */
async function readRestrictionLists(eslint, reports) {
  /** @type {Map<string, RestrictionList>} */
  const lists = new Map();
  for (const report of reports) {
    const rules = await rulesOf(eslint, report.filePath);
    for (const ruleId of RULES_WITH_OWN_MESSAGES) {
      const [severity, ...options] = rules[ruleId] ?? [];
      const restrictions = options.flatMap(restrictionsOf).map(({ message, ...source }) => ({ message, source: JSON.stringify(source) }));
      if (severity !== 0 && restrictions.length > 0) {
        const key = `${ruleId} ${JSON.stringify(options)}`;
        const list = lists.get(key) ?? { ruleId, restrictions, files: [] };
        list.files.push(report.file);
        lists.set(key, list);
      }
    }
  }
  return [...lists.values()];
}

/**
 * Returns the restrictions of one option of a rule.
 * `no-restricted-syntax` has one restriction per option. `no-restricted-imports` has one option with two lists.
 * @param {unknown} option
 * @returns {{ message: string }[]}
 */
function restrictionsOf(option) {
  if (typeof option !== 'object' || option === null) {
    return [];
  }
  /** @type {{ paths?: unknown[], patterns?: unknown[] }} */
  const lists = option;
  const isListOption = lists.paths !== undefined || lists.patterns !== undefined;
  const restrictions = isListOption ? [...(lists.paths ?? []), ...(lists.patterns ?? [])] : [option];
  return restrictions.filter(hasMessage);
}

/**
 * Says if a restriction has a message of its own. A restriction without one is not checked by this script.
 * @param {unknown} restriction
 * @returns {restriction is { message: string }}
 */
function hasMessage(restriction) {
  return typeof restriction === 'object' && restriction !== null && 'message' in restriction && typeof restriction.message === 'string';
}

/**
 * Checks that every message of every list fires in a canary that has this list.
 * One canary somewhere is not enough: the list of another layer is another list, and it can lose the restriction.
 * The text of the config is looked for as a part of the message: `no-restricted-imports` puts its own words before it.
 * Two restrictions with the same text are a problem too: the script could not tell which of them fired.
 * @param {CanaryReport[]} reports
 * @param {RestrictionList[]} lists
 * @returns {CheckResult}
 */
function checkLists(reports, lists) {
  const problems = [];
  /** @type {Map<string, Set<string>>} */
  const sourcesByMessage = new Map();
  let total = 0;
  let silent = 0;

  for (const list of lists) {
    const fired = reports
      .filter((report) => list.files.includes(report.file))
      .flatMap((report) => report.messages)
      .filter((message) => message.ruleId === list.ruleId);
    const folders = [...new Set(list.files.map((file) => posix.dirname(file)))].join(', ');

    for (const { message, source } of list.restrictions) {
      total += 1;
      sourcesByMessage.set(message, (sourcesByMessage.get(message) ?? new Set()).add(source));
      if (!fired.some((finding) => finding.text.includes(message))) {
        silent += 1;
        problems.push(`no canary in [${folders}] gets this message of ${list.ruleId}, and their list has it: "${message}"`);
      }
    }
  }

  for (const [message, sources] of sourcesByMessage) {
    if (sources.size > 1) {
      problems.push(`${String(sources.size)} restrictions have the same message. Give each its own text: "${message}"`);
    }
  }

  const fired = `${String(total - silent)} of ${String(total)}`;
  const summary = `Restrictions of the config:  ${fired} fired in a canary of their own layer (${String(lists.length)} lists)`;
  return { problems, summary };
}

/**
 * Checks that a canary gets the same rules as a real file with the same path.
 * A difference means that a block of eslint.config.mjs names a folder without the helper `withCanaries`.
 * Then the canaries prove some other set of rules, not the one that the real code gets.
 * @param {ESLint} eslint
 * @param {string} projectRoot
 * @param {CanaryReport[]} reports
 * @returns {Promise<CheckResult>}
 */
async function checkMirror(eslint, projectRoot, reports) {
  const problems = [];
  for (const report of reports) {
    const canaryRules = await rulesOf(eslint, report.filePath);
    const realRules = await rulesOf(eslint, resolve(projectRoot, report.file));
    const ruleIds = Object.keys({ ...canaryRules, ...realRules });
    const different = ruleIds.filter((ruleId) => JSON.stringify(canaryRules[ruleId]) !== JSON.stringify(realRules[ruleId]));
    if (different.length > 0) {
      problems.push(`${report.file}  the canary and the real path "${report.file}" get different rules: ${different.join(', ')}`);
    }
  }
  const summary = `Rules as on the real path:   ${String(reports.length - problems.length)} of ${String(reports.length)} canaries`;
  return { problems, summary };
}

/**
 * Checks that every rule that the config switches on by name fires in some canary.
 * @param {CanaryReport[]} reports
 * @returns {CheckResult}
 */
function checkNamedRules(reports) {
  const fired = new Set(reports.flatMap((report) => report.messages).map((message) => message.ruleId));
  const silentRules = NAMED_RULES.filter((ruleId) => !fired.has(ruleId));
  const problems = silentRules.map((ruleId) => `no canary makes the rule ${ruleId} fire. Add a line that breaks it, with a marker.`);
  const summary = `Rules switched on by name:   ${String(NAMED_RULES.length - silentRules.length)} of ${String(NAMED_RULES.length)} fired`;
  return { problems, summary };
}

/**
 * Checks that every layer has a clean canary. Without one, a rule that fires on correct code of the layer goes unseen.
 * @param {CanaryReport[]} reports
 * @returns {CheckResult}
 */
function checkCleanCanaries(reports) {
  const cleanFiles = reports.filter((report) => report.markers.length === 0).map((report) => report.file);
  const layersWithoutClean = LAYERS.filter((layer) => !cleanFiles.some((file) => posix.dirname(file) === layer));
  const problems = layersWithoutClean.map((layer) => `the layer ${layer} has no clean canary: a file with no marker and no message.`);
  const withClean = LAYERS.length - layersWithoutClean.length;
  const summary = `Clean canaries:              ${String(cleanFiles.length)}, in ${String(withClean)} of ${String(LAYERS.length)} layers`;
  return { problems, summary };
}

/**
 * Prints one line per canary: how many messages the file expects, how many it got, and the path.
 * @param {CanaryReport[]} reports
 */
function printTable(reports) {
  const cell = (/** @type {string | number} */ value) => String(value).padStart(10);
  console.log(`${cell('markers')}${cell('messages')}  canary`);
  for (const report of reports) {
    const note = report.problems.length > 0 ? '   <-- differs' : '';
    console.log(`${cell(report.markers.length)}${cell(report.messages.length)}  ${report.file}${note}`);
  }
}

/**
 * Lints the canaries, runs the checks, prints the result and sets the exit code.
 * ESLint runs with `ignore: false`, which removes the global ignores of the config: this is the only run that sees the canaries.
 */
async function main() {
  const projectRoot = resolve(import.meta.dirname, '..');
  const canaryRoot = resolve(projectRoot, CANARY_ROOT);

  const eslint = new ESLint({ cwd: projectRoot, ignore: false });
  const results = await eslint.lintFiles(CANARY_FILES);

  const reports = results
    .map((result) => compare(relative(canaryRoot, result.filePath).split(sep).join('/'), result))
    .sort((a, b) => a.file.localeCompare(b.file));
  const checks = [
    checkNamedRules(reports),
    checkLists(reports, await readRestrictionLists(eslint, reports)),
    await checkMirror(eslint, projectRoot, reports),
    checkCleanCanaries(reports),
  ];
  const problems = [...reports.flatMap((report) => report.problems), ...checks.flatMap((check) => check.problems)];

  console.log(`Lint rules against the canaries in ${CANARY_ROOT}/ (${String(reports.length)} files)\n`);
  printTable(reports);
  console.log(`\n${checks.map((check) => check.summary).join('\n')}\n`);

  if (problems.length === 0) {
    console.log('OK: every marker got its message, and there is no message without a marker.');
    return;
  }
  console.error(`FAILED: ${String(problems.length)} problem(s)\n`);
  for (const problem of problems) {
    console.error(`  ${problem}`);
  }
  process.exitCode = 1;
}

await main();
