import { test, type BrowserContext, type Locator, type Route } from '@playwright/test';

/**
 * Clean canary: framework code.
 * The framework is the place for browser actions, for network code and for the step runner.
 * So nothing in this file is a mistake, and it must get no lint message.
 */
export class CleanControl {
  constructor(
    readonly locator: Locator,
    private readonly context: BrowserContext,
  ) {}

  /** A control acts on its own locator. Only step classes must not do it. */
  async click(): Promise<void> {
    await this.locator.click();
  }

  /** The framework may answer requests: this is how the write guard works. */
  async blockWrites(): Promise<void> {
    await this.context.route('**/*', async (route: Route) => {
      if (route.request().method() === 'GET') {
        await route.continue();
      } else {
        await route.fulfill({ status: 204 });
      }
    });
  }

  /** It may also switch the network off and take its route away. */
  async stop(): Promise<void> {
    await this.context.setOffline(true);
    await this.context.unroute('**/*');
  }

  /** The step runner calls `test.step` and decides inside it. The rule `no-conditional-in-test` is off in the framework. */
  runStep(title: string, body: () => Promise<void>): Promise<void> {
    return test.step(title, async () => {
      if (title !== '') {
        await body();
      }
    });
  }
}
