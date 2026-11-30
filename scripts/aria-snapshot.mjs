#!/usr/bin/env node
// @ts-check
//
// Prints a page of the site as an accessibility tree: roles and names.
//
//   node scripts/aria-snapshot.mjs /contact-us
//   node scripts/aria-snapshot.mjs /about-us/leadership "await page.getByRole('link', { name: 'About Us' }).hover()"
//
// Why: `getByRole`, `getByLabel` and `getByText` find elements by what this tree shows.
// So a person or an AI agent chooses a locator from what is really on the page, not from memory.
//
// The first argument is a path of the site (or a full address). `BASE_URL` changes the site, as in the tests.
// The second argument is optional Playwright code that runs before the snapshot, to reach a state that
// needs an action first (an open menu, a typed value). It can use `page`. It comes from your own command line,
// like the code of `node -e`.
//
// Safety: the site is live. The script only reads.
// - The script opens only addresses on the host of the site (the host of `BASE_URL` or of the default site).
//   For any other host it stops with an error and exit code 1.
// - Analytics and other reports are stopped whatever their method is, with the same patterns as the tests.
// - Every other request that is not a read (GET, HEAD, OPTIONS) is stopped before it leaves the browser,
//   and the script prints each stopped request.
// - Service workers are blocked, because they could send requests that the script does not see.
// - The browser starts with the same cookie as the tests ("I understand" in the cookie notice),
//   so the snapshot shows the page that the tests see.
// - Do not use the script to click "Submit" on the contact form. A stopped request protects the site,
//   but the rule of the project is that a valid form is never submitted.
//
// This is a helper for writing tests. The tests and CI do not use it.

import { chromium } from '@playwright/test';

/** The site that the tests run against. The same default as `SITE_URL` in src/site/site-info.ts. */
const DEFAULT_SITE = 'https://www.bamfunds.com';

/** Requests with these methods only read data. */
const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Analytics and other reports. Keep in step with `telemetry` in src/site/site-info.ts. */
const TELEMETRY = [
  /^https:\/\/www\.google-analytics\.com\//,
  /^https:\/\/www\.google\.com\/recaptcha\/api2\/clr\?/,
  /^https:\/\/csp\.withgoogle\.com\//,
  /^https:\/\/www\.youtube\.com\/api\/stats\//,
  /^https:\/\/www\.youtube\.com\/youtubei\/v1\/log_event/,
  /^https:\/\/jnn-pa\.googleapis\.com\//,
];

/** The cookie of the cookie notice. Keep in step with `COOKIE_NOTICE_ACCEPTED` in src/site/site-info.ts. */
const COOKIE_NOTICE_ACCEPTED = { name: 'bamfunds_cookie_consent', value: 'true' };

const USAGE = 'Usage: node scripts/aria-snapshot.mjs <path or address> ["<Playwright code that uses page>"]';

/**
 * Runs the code from the command line with `page` in its scope.
 * `AsyncFunction` is the constructor of async functions. It has no global name, so it is taken from a sample.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} code
 * @returns {Promise<void>}
 */
async function runSteps(page, code) {
  const AsyncFunction = /** @type {FunctionConstructor} */ (Object.getPrototypeOf(async () => {}).constructor);
  await AsyncFunction('page', code)(page);
}

/**
 * Opens the address, runs the optional code and returns the accessibility tree of the page as text.
 * The context gets the same cookie as `storageState` in playwright.config.ts, so the cookie notice does not cover the page.
 *
 * @param {string} address
 * @param {string | undefined} code
 * @returns {Promise<string>}
 */
async function snapshot(address, code) {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ locale: 'en-US', serviceWorkers: 'block' });
    await context.addCookies([
      {
        ...COOKIE_NOTICE_ACCEPTED,
        domain: new URL(address).hostname,
        path: '/',
        expires: -1,
        httpOnly: false,
        secure: true,
        sameSite: 'Lax',
      },
    ]);
    await context.route('**/*', async (route, request) => {
      if (TELEMETRY.some((pattern) => pattern.test(request.url()))) {
        await route.abort('blockedbyclient');
        return;
      }
      if (READ_METHODS.has(request.method())) {
        await route.continue();
        return;
      }
      console.error(`Stopped a write request: ${request.method()} ${request.url().split('?')[0] ?? ''}`);
      await route.abort('blockedbyclient');
    });
    const page = await context.newPage();
    await page.goto(address);
    if (code !== undefined) {
      await runSteps(page, code);
    }
    return await page.locator('body').ariaSnapshot();
  } finally {
    await browser.close();
  }
}

const [target, code] = process.argv.slice(2);
if (target === undefined || target === '--help') {
  console.error(USAGE);
  process.exitCode = target === undefined ? 1 : 0;
} else {
  const site = new URL(process.env.BASE_URL?.trim() || DEFAULT_SITE);
  const address = new URL(target, site);
  if (address.host !== site.host) {
    console.error(`The script opens only addresses on ${site.host}, but this address is on ${address.host}: ${address.href}`);
    process.exitCode = 1;
  } else {
    console.log(await snapshot(address.href, code));
  }
}
