import type { StepOptions, StepRunner } from '@framework';

/** One call of `step`, as the recorder saw it. */
export interface RecordedStep {
  readonly title: string;
  /** `undefined` when the caller gave no options. */
  readonly options: StepOptions | undefined;
}

/**
 * A step runner without a report: it keeps every call of `step` and runs the body at once.
 * With it the `@step` decorator can be checked alone, without Playwright steps and without a browser.
 */
export class StepRecorder implements StepRunner {
  private readonly started: RecordedStep[] = [];

  step<Result>(title: string, body: () => Promise<Result>, options?: StepOptions): Promise<Result> {
    this.started.push({ title, options });
    return body();
  }

  /** The steps in the order they started. */
  steps(): readonly RecordedStep[] {
    return [...this.started];
  }

  /** The titles of the steps in the order they started. */
  titles(): readonly string[] {
    return this.started.map((started) => started.title);
  }
}
