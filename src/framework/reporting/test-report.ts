import { test, type Page, type TestStepInfo } from '@playwright/test';
import type { Logger } from './logger';
import type { ActionLog, StepOptions, StepRunner } from './report';
import { STEP_SCREENSHOT_TYPE, stepScreenshotName } from './report-contract';

/** A screenshot must not hold a test for long, for example when the page waits for a font. */
const SCREENSHOT_TIMEOUT_MS = 5_000;

/**
 * When a step gets a screenshot.
 * `every-step`: the report shows what the browser showed at the end of each step.
 * `failed-step`: only a failed step gets one. For a very big suite, where pictures cost time and disk space.
 */
export type StepScreenshots = 'every-step' | 'failed-step';

/**
 * The report of one test.
 *
 * A step is shown in the Playwright HTML report with every browser call inside it,
 * it is written to the text log of the test, and it gets a screenshot of the page when it ends.
 *
 * Step classes see this object as a `StepRunner`. Pages, components and controls see it as an `ActionLog`.
 */
export class TestReport implements StepRunner, ActionLog {
  private stepCount = 0;
  private openStep: string | undefined;

  constructor(
    private readonly page: Page,
    private readonly steps: Logger,
    private readonly actions: Logger,
    private readonly screenshots: StepScreenshots,
  ) {}

  /**
   * Runs `body` as a step with the given title.
   *
   * This method is not `async` on purpose: it returns the promise of `test.step` as it is.
   * Playwright then shows the line of the caller as the place of the step in its report.
   */
  step<Result>(title: string, body: () => Promise<Result>, options: StepOptions = {}): Promise<Result> {
    return test.step(title, async (stepInfo) => {
      const stepNumber = this.open(title);
      let failed = false;
      try {
        const result = await body();
        this.steps.info(`PASSED ${String(stepNumber)}. ${title}`);
        return result;
      } catch (error) {
        failed = true;
        this.steps.error(`FAILED ${String(stepNumber)}. ${title}: ${error instanceof Error ? error.message : String(error)}`);
        throw error;
      } finally {
        if (failed || this.screenshots === 'every-step') {
          await this.attachScreenshot(stepInfo, stepNumber, title, options.picture === 'full-page');
        }
        this.openStep = undefined;
      }
    });
  }

  action(message: string): void {
    this.actions.info(message);
  }

  /** Starts a step and returns its number. A step inside a step is a mistake in a step class. */
  private open(title: string): number {
    if (this.openStep !== undefined) {
      throw new Error(`Step "${title}" was called inside step "${this.openStep}". Move the shared code to a private method.`);
    }
    this.openStep = title;
    this.stepCount += 1;
    this.steps.info(`START  ${String(this.stepCount)}. ${title}`);
    return this.stepCount;
  }

  /**
   * Attaches a picture of what the browser shows at the end of a step.
   * CSS animations are brought to their end first: a picture taken in the middle of a fade-in shows a half-empty page.
   * It never fails the step. When there is no picture, for example because the page is already closed after a timeout,
   * the step keeps its own result and the log gets a warning.
   */
  private async attachScreenshot(stepInfo: TestStepInfo, stepNumber: number, title: string, fullPage: boolean): Promise<void> {
    try {
      const picture = await this.page.screenshot({
        type: 'jpeg',
        quality: 60,
        scale: 'css',
        fullPage,
        animations: 'disabled',
        timeout: SCREENSHOT_TIMEOUT_MS,
      });
      await stepInfo.attach(stepScreenshotName(stepNumber, title), { body: picture, contentType: STEP_SCREENSHOT_TYPE });
    } catch (error) {
      this.steps.warn(`No screenshot for step ${String(stepNumber)}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}
