import { readFileSync } from 'node:fs';
import { arch, platform, release } from 'node:os';
import { isAbsolute, relative, resolve } from 'node:path';
import type { FullResult, Reporter } from '@playwright/test/reporter';
import type { SourceConfig, SourceError, SourceSuite } from './run-source';
import { SummaryCollector } from './summary-collector';
import { SummaryWriter } from './summary-writer';
import type { Terminal } from './terminal';

/** The settings of the reporter in `playwright.config.ts`: `['./src/…/summary-reporter.ts', { outputFolder: '…' }]`. */
export interface SummaryReporterOptions {
  /** The folder of the report. A relative path starts at the folder of `playwright.config.ts`. */
  outputFolder?: string;
  /** Playwright adds this to the options of every reporter: the folder of `playwright.config.ts`. */
  configDir?: string;
  /**
   * Playwright adds this too. `list` means that the tests are only listed (`--list`) and nothing runs.
   * It is a private option of Playwright, not a part of its public API: it was checked in the source of 1.65.1
   * (`reporterCommandOptions` in `playwright/lib/runner/index.js`). If a later version renames it, the value is
   * `undefined`, so the reporter no longer sees `--list`: it then writes a report of a run where every test
   * is skipped, in the place of the report of the last real run. Nothing else breaks.
   */
  _mode?: string;
}

const DEFAULT_OUTPUT_FOLDER = 'test-report/summary';

/** The real terminal of the process. */
const PROCESS_TERMINAL: Terminal = {
  info: (line) => {
    process.stdout.write(`${line}\n`);
  },
  error: (line) => {
    process.stderr.write(`${line}\n`);
  },
};

/**
 * A Playwright reporter that writes a small report of the run: Markdown for a person who reads it on GitHub,
 * and JSON for a program. It stands next to the HTML report of Playwright and does not replace it.
 *
 * The class only connects the parts: `SummaryCollector` reads the results, `SummaryWriter` writes the files.
 * A report must never break a test run, so every error is caught here and shown as one line.
 *
 * Playwright creates a reporter by itself and needs the class as the default export of the file.
 * This is the only default export of the framework.
 */
export default class SummaryReporter implements Reporter {
  private readonly collector: SummaryCollector;
  private readonly writer: SummaryWriter;
  private readonly listOnly: boolean;
  private readonly runErrors: SourceError[] = [];
  private begun: { readonly config: SourceConfig; readonly suite: SourceSuite } | undefined;
  /** What `onExit` prints: the path of the start page, or the reason why there is no report. */
  private outcome: { readonly page: string } | { readonly problem: string } | undefined;

  /**
   * Playwright gives only `options`. A self-test gives its own `terminal` to read what the reporter prints.
   * The constructor must not throw, so a wrong value of `outputFolder` in the config gives the default folder.
   * A relative folder starts at the folder of the config, the same as for the HTML reporter
   * (`config.rootDir` is another folder: the folder of the tests).
   * The facts about Node.js and the system are those of this machine. After `merge-reports` it is the machine
   * that merged the shards, not the machines that ran the tests.
   */
  constructor(
    options: SummaryReporterOptions = {},
    private readonly terminal: Terminal = PROCESS_TERMINAL,
  ) {
    const folder = typeof options.outputFolder === 'string' && options.outputFolder !== '' ? options.outputFolder : DEFAULT_OUTPUT_FOLDER;
    this.writer = new SummaryWriter(resolve(options.configDir ?? process.cwd(), folder));
    this.collector = new SummaryCollector({ node: process.version, os: `${platform()} ${release()} (${arch()})` }, readFileSync);
    this.listOnly = options._mode === 'list';
  }

  /** `false`: this reporter does not show the progress of the run, so Playwright keeps its own terminal reporter. */
  printsToStdio(): boolean {
    return false;
  }

  /**
   * Playwright calls this with its full `FullConfig` and `Suite`. The types here name only the parts
   * that the summary reads, and the compiler checks that the full objects fit them.
   */
  onBegin(config: SourceConfig, suite: SourceSuite): void {
    this.begun = { config, suite };
  }

  /** An error that belongs to no test, for example a crash of a worker. */
  onError(error: SourceError): void {
    this.runErrors.push(error);
  }

  /**
   * Builds and writes the report.
   * The tree of tests from `onBegin` is read only now: at this moment it holds every attempt of every test.
   * `--list` runs nothing, so it writes nothing: a report of it would replace the report of the last real run
   * with "all skipped". An error is kept for `onExit` and not thrown further: Playwright would turn a green run
   * into a failed one.
   */
  async onEnd(result: FullResult): Promise<void> {
    if (this.listOnly) {
      return;
    }
    try {
      if (this.begun === undefined) {
        throw new Error('The run ended before it started, so there is nothing to report.');
      }
      const collected = this.collector.collect(this.begun.config, this.begun.suite, result, this.runErrors);
      this.outcome = { page: await this.writer.write(collected) };
    } catch (error) {
      this.outcome = { problem: error instanceof Error ? error.message : String(error) };
    }
  }

  /**
   * Prints one line. Playwright calls this when every reporter has finished `onEnd`, so the line comes after the totals of the run.
   * When the terminal itself is broken, for example its pipe is closed, there is no place left to say it,
   * and an error here would turn a green run into a failed one. So the run keeps its result.
   */
  onExit(): Promise<void> {
    try {
      if (this.outcome !== undefined && 'page' in this.outcome) {
        this.terminal.info(`Summary report: ${pathForTerminal(this.outcome.page)}`);
      } else if (this.outcome !== undefined) {
        this.terminal.error(`Summary report was not written. ${this.outcome.problem.replaceAll(/\s*[\r\n]+\s*/g, ' ')}`);
      }
    } catch {
      // Empty on purpose: see the comment of the method.
    }
    return Promise.resolve();
  }
}

/** A path from the current folder is short, and a terminal makes it a link. A path outside of it stays full. */
function pathForTerminal(file: string): string {
  const fromHere = relative(process.cwd(), file);
  return fromHere.startsWith('..') || isAbsolute(fromHere) ? file : fromHere;
}
