import { codeBlock, image, link, plainText, tableRow } from './markdown';
import type { RunSummary, RunTotals, StepStatus, StepSummary, TestStatus, TestSummary } from './run-summary';
import { SUMMARY_PAGE, linkBetween, testPagePath } from './summary-layout';

/**
 * Makes the Markdown pages of the report from the data of a run.
 *
 * These are pure functions: the same data always gives the same text. They read no file and no clock,
 * so a test checks them with a hand-made `RunSummary` and nothing else.
 */

/** The statuses that a person must look at. */
const NEEDS_ATTENTION: ReadonlySet<TestStatus> = new Set(['failed', 'timedOut', 'interrupted', 'flaky']);

const STATUS_NAMES: Readonly<Record<TestStatus, string>> = {
  passed: 'passed',
  failed: 'failed',
  flaky: 'flaky',
  skipped: 'skipped',
  timedOut: 'timed out',
  interrupted: 'interrupted',
};

/** A step that failed or did not finish is bold: it is the place where the test stopped. */
const STEP_STATUS_TEXTS: Readonly<Record<StepStatus, string>> = {
  passed: 'passed',
  failed: '**failed**',
  skipped: 'skipped',
  unfinished: '**did not finish**',
};

/** The longest piece of an error that the list of failed tests shows. The page of the test has the whole text. */
const MAX_ERROR_PREVIEW = 160;

/** A cell without a value. A dash shows that the value is missing, not that the page is broken. */
const NO_VALUE = '—';

/** One column of the table of tests. */
interface Column {
  readonly title: string;
  readonly align: 'left' | 'right';
  readonly cell: (test: TestSummary) => string;
}

/** The start page of the report, `summary.md`: the facts of the run, the problems first, then every test. */
export function renderSummary(run: RunSummary): string {
  const problems = run.tests.filter((test) => NEEDS_ATTENTION.has(test.status));
  return page([
    '# Test run summary',
    `**Run status: ${run.status}.** ${totalsText(run.totals)}`,
    list([
      `**Started:** ${startText(run.startedAt)}`,
      `**Duration:** ${durationText(run.durationMs)}`,
      `**Playwright:** ${plainText(run.facts.playwright)}`,
      `**Node.js:** ${plainText(run.facts.node)}`,
      `**OS:** ${plainText(run.facts.os)}`,
      `**Workers:** ${String(run.facts.workers)}`,
      `**Projects:** ${plainText(run.facts.projects.join(', ')) || NO_VALUE}`,
    ]),
    ...section('## Failed and flaky tests', problems.length === 0 ? [] : [list(problems.map((test) => problemLine(test)))]),
    ...section(
      '## Errors outside of tests',
      run.errors.map((error) => codeBlock(error)),
    ),
    '## All tests',
    run.tests.length === 0 ? 'The run has no tests.' : testTable(run),
  ]);
}

/** The page of one test, `tests/<key>.md`: its facts, its steps with screenshots, its errors and its log. */
export function renderTestPage(test: TestSummary): string {
  const pagePath = testPagePath(test.key);
  return page([
    `# ${plainText(fullTitle(test))}`,
    link('Back to the summary', linkBetween(pagePath, SUMMARY_PAGE)),
    `**Status: ${STATUS_NAMES[test.status]}.** Duration: ${durationText(test.durationMs)}. Retries: ${String(test.retries)}.`,
    list(testFacts(test)),
    '## Steps',
    ...(test.steps.length === 0 ? ['The test has no steps.'] : test.steps.flatMap((step) => stepBlocks(step, pagePath))),
    ...section(
      '## Errors',
      test.errors.map((error) => codeBlock(error)),
    ),
    ...section('## Log', test.log === undefined ? [] : [logText(test, test.log, pagePath)]),
  ]);
}

/** Blocks of Markdown need an empty line between them. A file ends with a line break. */
function page(blocks: readonly string[]): string {
  return `${blocks.join('\n\n')}\n`;
}

/** A heading with its blocks, or nothing when there is nothing to show under the heading. */
function section(heading: string, blocks: readonly string[]): string[] {
  return blocks.length === 0 ? [] : [heading, ...blocks];
}

function list(items: readonly string[]): string {
  return items.map((item) => `- ${item}`).join('\n');
}

function totalsText(totals: RunTotals): string {
  const parts = [
    `${String(totals.passed)} passed`,
    `${String(totals.failed)} failed`,
    `${String(totals.flaky)} flaky`,
    `${String(totals.skipped)} skipped`,
  ];
  return `Tests: ${String(totals.total)} (${parts.join(', ')}).`;
}

/** One line of the list of problems: the link to the page of the test, the status and the start of the error. */
function problemLine(test: TestSummary): string {
  const firstLine = test.errors[0]?.split('\n')[0] ?? '';
  const preview = firstLine.length > MAX_ERROR_PREVIEW ? `${firstLine.slice(0, MAX_ERROR_PREVIEW)}…` : firstLine;
  const line = `${link(fullTitle(test), testPagePath(test.key))} (${plainText(test.project)}): **${STATUS_NAMES[test.status]}**`;
  return preview === '' ? line : `${line}. ${plainText(preview)}`;
}

/** A run of one project gets no "Project" column: it would say the same in every row. */
function testTable(run: RunSummary): string {
  const columns = tableColumns(run.facts.projects.length > 1);
  return [
    tableRow(columns.map((column) => column.title)),
    tableRow(columns.map((column) => (column.align === 'right' ? '---:' : '---'))),
    ...run.tests.map((test) => tableRow(columns.map((column) => column.cell(test)))),
  ].join('\n');
}

function tableColumns(withProject: boolean): Column[] {
  const text = (value: string | undefined): string => (value === undefined || value === '' ? NO_VALUE : plainText(value));
  const columns: Column[] = [
    { title: 'ID', align: 'left', cell: (test) => text(test.id) },
    { title: 'Title', align: 'left', cell: (test) => link(titleWithoutId(test), testPagePath(test.key)) },
    { title: 'Project', align: 'left', cell: (test) => text(test.project) },
    { title: 'Suite', align: 'left', cell: (test) => text(test.suite) },
    { title: 'Severity', align: 'left', cell: (test) => text(test.severity) },
    { title: 'Area', align: 'left', cell: (test) => text(test.areas.join(', ')) },
    { title: 'Owner', align: 'left', cell: (test) => text(test.owner) },
    { title: 'Status', align: 'left', cell: (test) => statusText(test.status) },
    { title: 'Duration', align: 'right', cell: (test) => durationText(test.durationMs) },
  ];
  return columns.filter((column) => withProject || column.title !== 'Project');
}

/** The title as the HTML report of Playwright shows it: the `describe` blocks first, then the test. */
function fullTitle(test: TestSummary, ownTitle: string = test.title): string {
  return [...test.groups, ownTitle].join(' › ');
}

/** The title of a scenario starts with its id. The table has a column for the id, so the title is shown without it. */
function titleWithoutId(test: TestSummary): string {
  const prefix = `${test.id ?? ''} `;
  const hasIdInFront = test.id !== undefined && test.title.startsWith(prefix) && test.title.length > prefix.length;
  return fullTitle(test, hasIdInFront ? test.title.slice(prefix.length) : test.title);
}

/** A status that needs attention is bold, so the eye finds it in a long table. */
function statusText(status: TestStatus): string {
  return NEEDS_ATTENTION.has(status) ? `**${STATUS_NAMES[status]}**` : STATUS_NAMES[status];
}

/**
 * The facts of a test as the items of a list. A fact without a value gets no item.
 * After the named facts come the other annotations, for example `data-seed`. One without a text says "yes": the test has this mark.
 */
function testFacts(test: TestSummary): string[] {
  const facts: readonly (readonly [name: string, value: string | undefined])[] = [
    ['ID', test.id],
    ['Project', test.project],
    ['File', `${test.file}:${String(test.line)}`],
    ['Suite', test.suite],
    ['Severity', test.severity],
    ['Area', test.areas.join(', ')],
    ['Owner', test.owner],
    ['Requirement', test.requirement],
    ...test.annotations.map((annotation) => [annotation.type, annotation.description ?? 'yes'] as const),
  ];
  return facts.flatMap(([name, value]) => (value === undefined || value === '' ? [] : [`**${plainText(name)}:** ${plainText(value)}`]));
}

/** A step that did not finish shows no duration: nobody measured its time. */
function stepBlocks(step: StepSummary, pagePath: string): string[] {
  const duration = step.status === 'unfinished' ? '' : ` Duration: ${durationText(step.durationMs)}.`;
  return [
    `### ${String(step.number)}. ${plainText(step.title)}`,
    `Status: ${STEP_STATUS_TEXTS[step.status]}.${duration}`,
    ...(step.error === undefined ? [] : [codeBlock(step.error)]),
    ...(step.screenshot === undefined ? [] : [image(`The page after step ${String(step.number)}`, linkBetween(pagePath, step.screenshot))]),
  ];
}

function logText(test: TestSummary, logPath: string, pagePath: string): string {
  const fileName = logPath.slice(logPath.lastIndexOf('/') + 1);
  const counts = `Lines with a warning: ${String(test.logWarnings)}. Lines with an error: ${String(test.logErrors)}.`;
  return `${link(fileName, linkBetween(pagePath, logPath))}. ${counts}`;
}

/** `2026-11-28T14:13:38.123Z` -> `2026-11-28 14:13:38 UTC`. Only the text is cut: a `Date` would show the time zone of the machine. */
function startText(startedAt: string): string {
  return `${startedAt.slice(0, 10)} ${startedAt.slice(11, 19)} UTC`;
}

/**
 * A time for a person: `850 ms`, `12.3 s`, `2 min 5 s`, `1 h 4 min`.
 * The number is rounded before the unit is chosen, so 59 960 ms is `1 min 0 s` and never `60.0 s`.
 */
function durationText(milliseconds: number): string {
  if (milliseconds < 1_000) {
    return `${String(Math.round(milliseconds))} ms`;
  }
  const tenthsOfSecond = Math.round(milliseconds / 100);
  if (tenthsOfSecond < 600) {
    return `${(tenthsOfSecond / 10).toFixed(1)} s`;
  }
  const seconds = Math.round(milliseconds / 1_000);
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    return `${String(minutes)} min ${String(seconds % 60)} s`;
  }
  return `${String(Math.floor(minutes / 60))} h ${String(minutes % 60)} min`;
}
