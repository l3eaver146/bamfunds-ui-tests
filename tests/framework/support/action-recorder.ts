import type { ActionLog } from '@framework';

/**
 * Keeps the action lines that a control or a page writes, so a test can compare them with fixed values.
 * It is a hand-written fake of the `ActionLog` interface.
 */
export class ActionRecorder implements ActionLog {
  private readonly lines: string[] = [];

  action(message: string): void {
    this.lines.push(message);
  }

  /** The lines in the order they were written. */
  messages(): readonly string[] {
    return [...this.lines];
  }
}
