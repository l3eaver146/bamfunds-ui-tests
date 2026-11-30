/** What a control, a component or a page may do with the report: write one line about an action. */
export interface ActionLog {
  action(message: string): void;
}

/** How a step differs from the usual one. */
export interface StepOptions {
  /**
   * What the screenshot of the step shows.
   * `viewport` (the usual one): what a user sees in the browser window.
   * `full-page`: the whole page from top to bottom, for a check of things that do not fit in the window.
   */
  readonly picture?: 'viewport' | 'full-page';
}

/** What a step class may do with the report: run a piece of work as one named step. */
export interface StepRunner {
  step<Result>(title: string, body: () => Promise<Result>, options?: StepOptions): Promise<Result>;
}
