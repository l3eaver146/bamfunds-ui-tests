import type { Terminal } from '../../../src/framework/reporting/summary/terminal';

/** A terminal that keeps the lines, so a self-test reads what the reporter printed. */
export class RecordingTerminal implements Terminal {
  private readonly infoLines: string[] = [];
  private readonly errorLines: string[] = [];

  info(line: string): void {
    this.infoLines.push(line);
  }

  error(line: string): void {
    this.errorLines.push(line);
  }

  /** The lines of the standard output, in the order they were written. */
  printed(): readonly string[] {
    return [...this.infoLines];
  }

  /** The lines of the standard error output, in the order they were written. */
  problems(): readonly string[] {
    return [...this.errorLines];
  }
}
