import { expect, type Page, type TestInfo } from '@playwright/test';
import { step, type StepHost, type StepRunner } from '@framework';
import { TestLog } from '../../../src/framework/reporting/test-log';
import { TestReport, type StepScreenshots } from '../../../src/framework/reporting/test-report';
import { loggedLines } from '../support/logged-lines';
import { test } from '../support/offline-test';
import { PictureProbe } from '../support/picture-probe';

/** A report that a test builds by hand, together with the log that the report writes to. */
interface ReportUnderTest {
  readonly report: TestReport;
  readonly log: TestLog;
}

function createReport(page: Page, screenshots: StepScreenshots): ReportUnderTest {
  const log = new TestLog();
  return { report: new TestReport(page, log.logger('STEP'), log.logger('UI'), screenshots), log };
}

/** The step screenshots that the running test has got so far. */
function stepScreenshots(testInfo: TestInfo): TestInfo['attachments'] {
  return testInfo.attachments.filter((attachment) => attachment.contentType === 'image/jpeg');
}

function stepScreenshotNames(testInfo: TestInfo): readonly string[] {
  return stepScreenshots(testInfo).map((attachment) => attachment.name);
}

/** The file of one step screenshot. A missing picture means that the test itself is wrong, so it is an error. */
function stepScreenshotFile(testInfo: TestInfo, name: string): Buffer {
  const file = stepScreenshots(testInfo).find((attachment) => attachment.name === name)?.body;
  if (file === undefined) {
    throw new Error(`The test has no step screenshot with the name "${name}"`);
  }
  return file;
}

/** A page that does not fit into the browser window: it is 2000 pixels high. */
const TALL_PAGE = '<style>body { margin: 0; }</style><div style="height: 2000px">A page that is higher than the window</div>';

/** Every JPEG file starts with these three bytes. */
const JPEG_START = Buffer.from([0xff, 0xd8, 0xff]);

/** A step class as the site layer writes them: the report comes through the constructor, the steps are methods. */
class BasketSteps implements StepHost {
  private readonly items: string[] = [];

  constructor(readonly report: StepRunner) {}

  @step((item: string) => `Add "${item}" to the basket`)
  add(item: string): Promise<number> {
    this.items.push(item);
    return Promise.resolve(this.items.length);
  }

  @step('Pay for the basket')
  pay(): Promise<void> {
    return Promise.reject(new Error(`Cannot pay for ${String(this.items.length)} item(s): the shop is closed`));
  }

  /** A mistake on purpose: a step that calls other steps. */
  @step('Add two items')
  async addTwo(): Promise<void> {
    await this.add('pen');
    await this.add('book');
  }
}

test.describe('TestReport', () => {
  test('writes START and PASSED with the number of the step, and returns the value of the body', async ({ page }) => {
    const { report, log } = createReport(page, 'failed-step');

    const cards = await report.step('Count the cards', () => Promise.resolve(3));

    expect(cards).toBe(3);
    expect(loggedLines(log.text())).toEqual([
      { level: 'INFO', source: 'STEP', message: 'START  1. Count the cards' },
      { level: 'INFO', source: 'STEP', message: 'PASSED 1. Count the cards' },
    ]);
  });

  test('gives the steps the numbers 1, 2, 3 in the order they run', async ({ page }) => {
    const { report, log } = createReport(page, 'failed-step');

    await report.step('Open the page', () => Promise.resolve());
    await report.step('Fill the form', () => Promise.resolve());
    await report.step('Check the message', () => Promise.resolve());

    expect(loggedLines(log.text()).map((line) => line.message)).toEqual([
      'START  1. Open the page',
      'PASSED 1. Open the page',
      'START  2. Fill the form',
      'PASSED 2. Fill the form',
      'START  3. Check the message',
      'PASSED 3. Check the message',
    ]);
  });

  test('writes FAILED with the text of the error and throws the same error to the caller', async ({ page }) => {
    const { report, log } = createReport(page, 'failed-step');
    const failure = new Error('The card is not on the page');

    await expect(report.step('Find the card', () => Promise.reject(failure))).rejects.toBe(failure);

    expect(loggedLines(log.text())).toEqual([
      { level: 'INFO', source: 'STEP', message: 'START  1. Find the card' },
      { level: 'ERROR', source: 'STEP', message: 'FAILED 1. Find the card: The card is not on the page' },
    ]);
  });

  test('refuses a step inside a step with a hint, and the next step works as usual', async ({ page }) => {
    const { report, log } = createReport(page, 'failed-step');

    const nested = report.step('Outer', () => report.step('Inner', () => Promise.resolve()));
    await expect(nested).rejects.toThrow('Step "Inner" was called inside step "Outer". Move the shared code to a private method.');
    const next = await report.step('Next', () => Promise.resolve('done'));

    expect(next).toBe('done');
    expect(loggedLines(log.text()).map((line) => line.message)).toEqual([
      'START  1. Outer',
      'FAILED 1. Outer: Step "Inner" was called inside step "Outer". Move the shared code to a private method.',
      'START  2. Next',
      'PASSED 2. Next',
    ]);
  });

  test('writes an action with the logger of actions, not with the logger of steps', ({ page }) => {
    const { report, log } = createReport(page, 'failed-step');

    report.action('Click button "Go"');

    expect(loggedLines(log.text())).toEqual([{ level: 'INFO', source: 'UI', message: 'Click button "Go"' }]);
  });
});

// No "@" in a title of this file: Playwright would read the word after it as a tag of the test.
test.describe('TestReport with methods marked by the step decorator', () => {
  test('numbers the methods as steps and makes each title from the arguments', async ({ page }) => {
    const { report, log } = createReport(page, 'failed-step');
    const basket = new BasketSteps(report);

    const afterPen = await basket.add('pen');
    const afterBook = await basket.add('book');

    expect([afterPen, afterBook]).toEqual([1, 2]);
    expect(loggedLines(log.text()).map((line) => line.message)).toEqual([
      'START  1. Add "pen" to the basket',
      'PASSED 1. Add "pen" to the basket',
      'START  2. Add "book" to the basket',
      'PASSED 2. Add "book" to the basket',
    ]);
  });

  test('writes FAILED for a method that throws, and the caller gets the error of the method', async ({ page }) => {
    const { report, log } = createReport(page, 'failed-step');
    const basket = new BasketSteps(report);
    await basket.add('pen');

    await expect(basket.pay()).rejects.toThrow('Cannot pay for 1 item(s): the shop is closed');

    expect(loggedLines(log.text()).at(-1)).toEqual({
      level: 'ERROR',
      source: 'STEP',
      message: 'FAILED 2. Pay for the basket: Cannot pay for 1 item(s): the shop is closed',
    });
  });

  test('refuses a marked method that calls another marked method, and the next step works', async ({ page }) => {
    const { report, log } = createReport(page, 'failed-step');
    const basket = new BasketSteps(report);
    const refusal = 'Step "Add "pen" to the basket" was called inside step "Add two items". Move the shared code to a private method.';

    await expect(basket.addTwo()).rejects.toThrow(refusal);
    const itemsInBasket = await basket.add('book');

    expect(itemsInBasket).toBe(1);
    expect(loggedLines(log.text()).map((line) => line.message)).toEqual([
      'START  1. Add two items',
      `FAILED 1. Add two items: ${refusal}`,
      'START  2. Add "book" to the basket',
      'PASSED 2. Add "book" to the basket',
    ]);
  });
});

test.describe('TestReport screenshots', () => {
  test('with "every-step" a passed step gets a JPEG picture named by its number and title', async ({ page }, testInfo) => {
    await page.setContent('<h1>Home</h1>');
    const { report } = createReport(page, 'every-step');

    await report.step('Open the home page', () => Promise.resolve());

    expect(stepScreenshotNames(testInfo)).toEqual(['01 Open the home page.jpg']);
    expect(stepScreenshots(testInfo)[0]?.body?.subarray(0, JPEG_START.length)).toEqual(JPEG_START);
  });

  test('with "every-step" a failed step gets a picture too', async ({ page }, testInfo) => {
    await page.setContent('<h1>Home</h1>');
    const { report } = createReport(page, 'every-step');

    await report.step('Open the home page', () => Promise.resolve());
    await expect(report.step('Find the card', () => Promise.reject(new Error('No card')))).rejects.toThrow('No card');

    expect(stepScreenshotNames(testInfo)).toEqual(['01 Open the home page.jpg', '02 Find the card.jpg']);
  });

  test('with "failed-step" a passed step gets no picture, and a failed step gets one', async ({ page }, testInfo) => {
    await page.setContent('<h1>Home</h1>');
    const { report } = createReport(page, 'failed-step');

    await report.step('Open the home page', () => Promise.resolve());
    expect(stepScreenshotNames(testInfo)).toEqual([]);

    await expect(report.step('Find the card', () => Promise.reject(new Error('No card')))).rejects.toThrow('No card');
    expect(stepScreenshotNames(testInfo)).toEqual(['02 Find the card.jpg']);
  });

  test('the picture of a usual step shows what is in the browser window', async ({ page }, testInfo) => {
    await page.setContent(TALL_PAGE);
    const { report } = createReport(page, 'every-step');

    await report.step('Look at the page', () => Promise.resolve());

    const size = await new PictureProbe(page).size(stepScreenshotFile(testInfo, '01 Look at the page.jpg'));
    expect(size).toEqual(page.viewportSize());
  });

  test('the picture of a step with the option "full-page" shows the whole page from top to bottom', async ({ page }, testInfo) => {
    await page.setContent(TALL_PAGE);
    const { report } = createReport(page, 'every-step');

    await report.step('Look at the whole page', () => Promise.resolve(), { picture: 'full-page' });

    const size = await new PictureProbe(page).size(stepScreenshotFile(testInfo, '01 Look at the whole page.jpg'));
    expect(size).toEqual({ width: page.viewportSize()?.width, height: 2000 });
  });

  /**
   * The green block needs ten minutes to fade in. A plain screenshot at the end of the step would show a white page.
   * The check reads the colour in the middle of the picture: white has 255 of red, the green of the block has none.
   * JPEG changes a colour a little, so the limits are wide.
   */
  test('the picture shows the end of a CSS animation, not a page that is still half empty', async ({ page }, testInfo) => {
    await page.setContent(`
      <style>
        body { margin: 0; background: white; }
        div { height: 100vh; background: rgb(0, 128, 0); animation: fade-in 600s linear forwards; }
        @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
      </style>
      <div></div>`);
    const { report } = createReport(page, 'every-step');

    await report.step('Open the page', () => Promise.resolve());

    const colour = await new PictureProbe(page).colourInTheMiddle(stepScreenshotFile(testInfo, '01 Open the page.jpg'));
    expect(colour.red).toBeLessThan(60);
    expect(colour.green).toBeGreaterThan(100);
  });

  test('a failed step keeps its own error when the page is closed and no picture can be taken', async ({ page }, testInfo) => {
    const { report, log } = createReport(page, 'every-step');
    const closePageAndFail = async (): Promise<never> => {
      await page.close();
      throw new Error('The body failed first');
    };

    await expect(report.step('Close the page', closePageAndFail)).rejects.toThrow('The body failed first');

    const [start, failed, noScreenshot] = loggedLines(log.text());
    expect(start?.message).toBe('START  1. Close the page');
    expect(failed).toEqual({ level: 'ERROR', source: 'STEP', message: 'FAILED 1. Close the page: The body failed first' });
    expect(noScreenshot?.level).toBe('WARN');
    expect(noScreenshot?.message).toContain('No screenshot for step 1: ');
    expect(stepScreenshotNames(testInfo)).toEqual([]);
  });

  test('a passed step stays passed when the page is closed and no picture can be taken', async ({ page }) => {
    const { report, log } = createReport(page, 'every-step');
    const closePage = async (): Promise<string> => {
      await page.close();
      return 'closed';
    };

    const result = await report.step('Close the page', closePage);

    expect(result).toBe('closed');
    expect(loggedLines(log.text()).map((line) => line.level)).toEqual(['INFO', 'INFO', 'WARN']);
  });
});

test.describe('TestReport screenshots on a screen with two device pixels for one CSS pixel', () => {
  test.use({ deviceScaleFactor: 2 });

  test('the picture has the size of the window in CSS pixels, so a sharp screen does not make the file four times bigger', async ({
    page,
  }, testInfo) => {
    await page.setContent('<h1>Home</h1>');
    const { report } = createReport(page, 'every-step');

    await report.step('Open the home page', () => Promise.resolve());

    const size = await new PictureProbe(page).size(stepScreenshotFile(testInfo, '01 Open the home page.jpg'));
    expect(size).toEqual(page.viewportSize());
  });
});
