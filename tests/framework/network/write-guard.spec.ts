import { expect, test as base, type Page } from '@playwright/test';
import { WriteGuard, type WriteGuardRules } from '../../../src/framework/network/write-guard';
import { TestLog } from '../../../src/framework/reporting/test-log';
import { FakeServer, PAGE_ORIGIN, WRITE_ORIGIN } from '../support/fake-server';
import { loggedLines } from '../support/logged-lines';
import { PageScript } from '../support/page-script';

/** A made-up statistics service, for the telemetry rule. */
const STATS_ORIGIN = 'https://stats.invalid';

/** A made-up site of somebody else, for example a video player that a page shows. No rule names it. */
const OTHER_ORIGIN = 'https://video.invalid';

/** The made-up site keeps its data on the write server, so the addresses of that server belong to the site. */
const SITE = [/^https:\/\/blocked\.invalid\//];

/** The page that the tests send requests from. Its form sends the data with a real page load, without a script. */
const HOME_PAGE = `
  <title>Home</title>
  <h1>Home</h1>
  <form method="post" action="${WRITE_ORIGIN}/contact">
    <input name="email" value="ann@example.com">
    <button>Send</button>
  </form>`;

/** Everything that a test of the guard works with. */
interface GuardedSite {
  /** A page of the made-up site, already open. */
  readonly page: Page;
  /** Sends requests from inside that page, as the scripts of a site do. */
  readonly script: PageScript;
  readonly guard: WriteGuard;
  /** The log that the guard writes to. */
  readonly log: TestLog;
  /** The network behind the guard. */
  readonly server: FakeServer;
}

interface GuardFixtures {
  /** The rules of the guard. A group of tests changes them with `test.use`. */
  rules: WriteGuardRules;
  site: GuardedSite;
}

/**
 * These tests do not use the `test` of the framework. Its own guard fails a test when a write was stopped,
 * and here a stopped write is the expected result. So every test gets a new browser context with a guard of its own.
 */
const test = base.extend<GuardFixtures>({
  rules: [{ site: SITE, telemetry: [], pageLoad: [] }, { option: true }],

  /**
   * The server is connected first and the guard second. Playwright asks the newest route first,
   * so a request meets the guard before the server: the network is behind the guard, as on a real site.
   */
  site: async ({ browser, rules }, use) => {
    const context = await browser.newContext();
    try {
      const server = new FakeServer();
      server.addPage('/', HOME_PAGE);
      await server.listenOn(context);
      const log = new TestLog();
      const guard = new WriteGuard(context, rules, log.logger('NET'));
      await guard.start();
      const page = await context.newPage();
      await page.goto(`${PAGE_ORIGIN}/`);
      await use({ page, script: new PageScript(page), guard, log, server });
    } finally {
      await context.close();
    }
  },
});

test.describe('WriteGuard and requests that only read', () => {
  test('lets the page itself load through the routes behind the guard', async ({ site }) => {
    await expect(site.page.getByRole('heading')).toHaveText('Home');
    expect(site.server.requests()).toEqual([`GET ${PAGE_ORIGIN}/`]);
  });

  for (const method of ['GET', 'HEAD', 'OPTIONS']) {
    test(`lets a request with the method ${method} go on, and does not remember it`, async ({ site }) => {
      const result = await site.script.send(method, `${PAGE_ORIGIN}/?page=2`);

      expect(result).toBe('answered');
      expect(site.server.requests()).toContain(`${method} ${PAGE_ORIGIN}/?page=2`);
      expect(site.guard.unexpectedWrites()).toEqual([]);
      expect(site.log.text()).toBe('');
    });
  }
});

test.describe('WriteGuard and requests that can change data', () => {
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
    test(`stops a request with the method ${method} before the network, and remembers it`, async ({ site }) => {
      const url = `${WRITE_ORIGIN}/api/items?id=7`;

      const result = await site.script.send(method, url);

      expect(result).toBe('failed');
      expect(site.server.requestsTo(WRITE_ORIGIN)).toEqual([]);
      expect(site.guard.unexpectedWrites()).toEqual([{ method, url }]);
    });
  }

  test('stops a beacon of navigator.sendBeacon, and remembers it', async ({ site }) => {
    const url = `${WRITE_ORIGIN}/beacon`;

    await site.script.sendBeacon(url);

    await expect.poll(() => site.guard.unexpectedWrites()).toEqual([{ method: 'POST', url }]);
    expect(site.server.requestsTo(WRITE_ORIGIN)).toEqual([]);
  });

  test('stops a real submit of a form, and remembers it', async ({ site }) => {
    await site.page.getByRole('button', { name: 'Send' }).click();

    await expect.poll(() => site.guard.unexpectedWrites()).toEqual([{ method: 'POST', url: `${WRITE_ORIGIN}/contact` }]);
    expect(site.server.requestsTo(WRITE_ORIGIN)).toEqual([]);
  });

  test('guards every page of the browser context, also a page that opens later', async ({ site }) => {
    const laterPage = await site.page.context().newPage();
    await laterPage.goto(`${PAGE_ORIGIN}/`);

    const result = await new PageScript(laterPage).send('POST', `${WRITE_ORIGIN}/from-the-second-page`);

    expect(result).toBe('failed');
    expect(site.guard.unexpectedWrites()).toEqual([{ method: 'POST', url: `${WRITE_ORIGIN}/from-the-second-page` }]);
  });

  test('writes a warning about a stopped request to the log, without the query of the address', async ({ site }) => {
    await site.script.send('POST', `${WRITE_ORIGIN}/save?token=secret`);

    expect(loggedLines(site.log.text())).toEqual([
      { level: 'WARN', source: 'NET', message: `Stopped a write request: POST ${WRITE_ORIGIN}/save` },
    ]);
  });
});

test.describe('WriteGuard.failOnUnexpectedWrites', () => {
  test('throws nothing when the page only read data', async ({ site }) => {
    await site.script.send('GET', `${PAGE_ORIGIN}/`);

    expect(() => {
      site.guard.failOnUnexpectedWrites();
    }).not.toThrow();
  });

  test('throws an error with the method and the address of every stopped request', async ({ site }) => {
    await site.script.send('POST', `${WRITE_ORIGIN}/save?token=secret`);
    await site.script.send('DELETE', `${WRITE_ORIGIN}/users/7?force=true`);

    expect(() => {
      site.guard.failOnUnexpectedWrites();
    }).toThrow(
      `The page tried to change data on the server. Stopped requests: POST ${WRITE_ORIGIN}/save, DELETE ${WRITE_ORIGIN}/users/7`,
    );
  });

  test('leaves the query out of the error, because a query can hold the data that a user typed', async ({ site }) => {
    await site.script.send('POST', `${WRITE_ORIGIN}/save?token=secret`);
    await site.script.send('DELETE', `${WRITE_ORIGIN}/users/7?force=true`);

    expect(() => {
      site.guard.failOnUnexpectedWrites();
    }).not.toThrow(/\?|secret|force/);
  });
});

test.describe('WriteGuard.goOffline and sendAttempts', () => {
  test('sendAttempts refuses to answer before goOffline, and the error says what to do', ({ site }) => {
    expect(() => site.guard.sendAttempts()).toThrow('WriteGuard.sendAttempts() needs goOffline() first');
  });

  test('goOffline takes the browser offline and writes it to the log', async ({ site }) => {
    expect(await site.script.isOnline()).toBe(true);

    await site.guard.goOffline();

    expect(await site.script.isOnline()).toBe(false);
    expect(loggedLines(site.log.text())).toEqual([{ level: 'INFO', source: 'NET', message: 'The browser is offline now' }]);
  });

  test('sendAttempts gives an empty list when the page sent nothing after goOffline', async ({ site }) => {
    await site.script.send('POST', `${WRITE_ORIGIN}/draft`);

    await site.guard.goOffline();

    expect(site.guard.sendAttempts()).toEqual([]);
  });

  test('sendAttempts gives only the writes that the page tried after goOffline', async ({ site }) => {
    await site.script.send('POST', `${WRITE_ORIGIN}/draft`);
    await site.guard.goOffline();

    await site.script.send('POST', `${WRITE_ORIGIN}/send`);

    expect(site.guard.sendAttempts()).toEqual([{ method: 'POST', url: `${WRITE_ORIGIN}/send` }]);
    expect(site.guard.unexpectedWrites()).toEqual([
      { method: 'POST', url: `${WRITE_ORIGIN}/draft` },
      { method: 'POST', url: `${WRITE_ORIGIN}/send` },
    ]);
  });
});

test.describe('WriteGuard with a telemetry rule', () => {
  test.use({ rules: { site: SITE, telemetry: [/^https:\/\/stats\.invalid\//], pageLoad: [] } });

  for (const method of ['GET', 'POST']) {
    test(`stops a request with the method ${method} to a telemetry address, and never counts it as a write`, async ({ site }) => {
      const result = await site.script.send(method, `${STATS_ORIGIN}/collect?visitor=42`);

      expect(result).toBe('failed');
      expect(site.server.requestsTo(STATS_ORIGIN)).toEqual([]);
      expect(site.guard.unexpectedWrites()).toEqual([]);
      expect(() => {
        site.guard.failOnUnexpectedWrites();
      }).not.toThrow();
      expect(loggedLines(site.log.text())).toEqual([
        { level: 'INFO', source: 'NET', message: `Dropped a telemetry request: ${method} ${STATS_ORIGIN}/collect` },
      ]);
    });
  }

  test('does not count a telemetry request as an attempt to send after goOffline', async ({ site }) => {
    await site.guard.goOffline();

    await site.script.send('POST', `${STATS_ORIGIN}/collect`);

    expect(site.guard.sendAttempts()).toEqual([]);
  });

  test('after goOffline counts a write to another address, but not a telemetry request', async ({ site }) => {
    await site.guard.goOffline();

    await site.script.send('POST', `${STATS_ORIGIN}/collect`);
    await site.script.send('POST', `${OTHER_ORIGIN}/report`);

    expect(site.guard.sendAttempts()).toEqual([{ method: 'POST', url: `${OTHER_ORIGIN}/report` }]);
    expect(loggedLines(site.log.text())).toEqual([
      { level: 'INFO', source: 'NET', message: 'The browser is offline now' },
      { level: 'INFO', source: 'NET', message: `Dropped a telemetry request: POST ${STATS_ORIGIN}/collect` },
      { level: 'WARN', source: 'NET', message: `Stopped a write request: POST ${OTHER_ORIGIN}/report` },
    ]);
  });

  test('still stops and remembers a write to any other address', async ({ site }) => {
    await site.script.send('POST', `${WRITE_ORIGIN}/save`);

    expect(site.guard.unexpectedWrites()).toEqual([{ method: 'POST', url: `${WRITE_ORIGIN}/save` }]);
  });
});

test.describe('WriteGuard with a rule that has the "g" flag', () => {
  // A pattern with the "g" flag remembers where its last search ended. A careless check would then miss every second request.
  test.use({ rules: { site: [/blocked\.invalid/g], telemetry: [/stats\.invalid/g], pageLoad: [] } });

  test('uses the telemetry rule for every request, not only for every second one', async ({ site }) => {
    await site.script.send('POST', `${STATS_ORIGIN}/collect`);
    await site.script.send('POST', `${STATS_ORIGIN}/collect`);
    await site.script.send('POST', `${STATS_ORIGIN}/collect`);

    expect(site.guard.unexpectedWrites()).toEqual([]);
    expect(site.server.requestsTo(STATS_ORIGIN)).toEqual([]);
  });

  test('uses the site rule for every request, and gives the same answer every time it is asked', async ({ site }) => {
    const save = { method: 'POST', url: `${WRITE_ORIGIN}/save` };
    await site.script.send('POST', save.url);
    await site.script.send('POST', save.url);
    await site.script.send('POST', save.url);

    expect(site.guard.unexpectedWrites()).toEqual([save, save, save]);
    expect(site.guard.unexpectedWrites()).toEqual([save, save, save]);
  });
});

test.describe('WriteGuard with a page-load rule', () => {
  // The made-up site asks for a token with a POST request while its page loads, as a page with reCAPTCHA does.
  test.use({ rules: { site: SITE, telemetry: [], pageLoad: [/^https:\/\/blocked\.invalid\/token\?/] } });

  test('stops a page-load write, but does not report it as unexpected', async ({ site }) => {
    const result = await site.script.send('POST', `${WRITE_ORIGIN}/token?load=1`);

    expect(result).toBe('failed');
    expect(site.server.requestsTo(WRITE_ORIGIN)).toEqual([]);
    expect(site.guard.unexpectedWrites()).toEqual([]);
    expect(() => {
      site.guard.failOnUnexpectedWrites();
    }).not.toThrow();
  });

  test('pageLoadWrites lists the page-load writes of the page, and no other stopped write', async ({ site }) => {
    expect(site.guard.pageLoadWrites()).toEqual([]);

    await site.script.send('POST', `${WRITE_ORIGIN}/token?load=1`);
    await site.script.send('POST', `${WRITE_ORIGIN}/save`);

    expect(site.guard.pageLoadWrites()).toEqual([{ method: 'POST', url: `${WRITE_ORIGIN}/token?load=1` }]);
  });

  test('pageLoadWrites leaves out a write of the same kind that comes after goOffline', async ({ site }) => {
    await site.script.send('POST', `${WRITE_ORIGIN}/token?load=1`);
    await site.guard.goOffline();

    await site.script.send('POST', `${WRITE_ORIGIN}/token?send=1`);

    expect(site.guard.pageLoadWrites()).toEqual([{ method: 'POST', url: `${WRITE_ORIGIN}/token?load=1` }]);
  });

  test('reports the same kind of write as an attempt to send when it comes after goOffline', async ({ site }) => {
    await site.script.send('POST', `${WRITE_ORIGIN}/token?load=1`);
    await site.guard.goOffline();

    await site.script.send('POST', `${WRITE_ORIGIN}/token?send=1`);

    expect(site.guard.sendAttempts()).toEqual([{ method: 'POST', url: `${WRITE_ORIGIN}/token?send=1` }]);
    expect(site.guard.unexpectedWrites()).toEqual([]);
  });

  test('writes a plain line about a page-load write, and a warning about the same kind of write after goOffline', async ({ site }) => {
    await site.script.send('POST', `${WRITE_ORIGIN}/token?load=1`);
    await site.guard.goOffline();

    await site.script.send('POST', `${WRITE_ORIGIN}/token?send=1`);

    expect(loggedLines(site.log.text())).toEqual([
      { level: 'INFO', source: 'NET', message: `Stopped a page-load write request: POST ${WRITE_ORIGIN}/token` },
      { level: 'INFO', source: 'NET', message: 'The browser is offline now' },
      { level: 'WARN', source: 'NET', message: `Stopped a write request: POST ${WRITE_ORIGIN}/token` },
    ]);
  });
});

test.describe('WriteGuard with a page-load rule for an address of another site', () => {
  // A real page asks a captcha service for a token. The service is not a part of the site, but the request still means "sending".
  test.use({ rules: { site: SITE, telemetry: [], pageLoad: [/^https:\/\/video\.invalid\/token\?/] } });

  test('pageLoadWrites lists the request, and it does not fail the test', async ({ site }) => {
    await site.script.send('POST', `${OTHER_ORIGIN}/token?load=1`);

    expect(site.guard.pageLoadWrites()).toEqual([{ method: 'POST', url: `${OTHER_ORIGIN}/token?load=1` }]);
    expect(site.guard.unexpectedWrites()).toEqual([]);
  });

  test('reports the same kind of request as an attempt to send when it comes after goOffline', async ({ site }) => {
    await site.script.send('POST', `${OTHER_ORIGIN}/token?load=1`);
    await site.guard.goOffline();

    await site.script.send('POST', `${OTHER_ORIGIN}/token?send=1`);

    expect(site.guard.sendAttempts()).toEqual([{ method: 'POST', url: `${OTHER_ORIGIN}/token?send=1` }]);
  });
});

test.describe('WriteGuard and a write to another site', () => {
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
    test(`stops a request with the method ${method} before the network, although no rule names its address`, async ({ site }) => {
      const result = await site.script.send(method, `${OTHER_ORIGIN}/report?video=7`);

      expect(result).toBe('failed');
      expect(site.server.requestsTo(OTHER_ORIGIN)).toEqual([]);
    });
  }

  test('does not count it as a write to the site, so it does not fail the test', async ({ site }) => {
    await site.script.send('POST', `${OTHER_ORIGIN}/report`);

    expect(site.guard.unexpectedWrites()).toEqual([]);
    expect(() => {
      site.guard.failOnUnexpectedWrites();
    }).not.toThrow();
  });

  test('writes a plain line about it to the log, without the query of the address', async ({ site }) => {
    await site.script.send('POST', `${OTHER_ORIGIN}/report?video=7`);

    expect(loggedLines(site.log.text())).toEqual([
      { level: 'INFO', source: 'NET', message: `Stopped a write request to another site: POST ${OTHER_ORIGIN}/report` },
    ]);
  });

  test('counts it as an attempt to send after goOffline, because a form can post to any address', async ({ site }) => {
    await site.guard.goOffline();

    await site.script.send('POST', `${OTHER_ORIGIN}/report`);
    await site.script.send('POST', `${WRITE_ORIGIN}/send`);

    expect(site.guard.sendAttempts()).toEqual([
      { method: 'POST', url: `${OTHER_ORIGIN}/report` },
      { method: 'POST', url: `${WRITE_ORIGIN}/send` },
    ]);
  });

  test('writes a warning about it to the log when it comes after goOffline', async ({ site }) => {
    await site.guard.goOffline();

    await site.script.send('POST', `${OTHER_ORIGIN}/report?video=7`);

    expect(loggedLines(site.log.text())).toEqual([
      { level: 'INFO', source: 'NET', message: 'The browser is offline now' },
      { level: 'WARN', source: 'NET', message: `Stopped a write request: POST ${OTHER_ORIGIN}/report` },
    ]);
  });

  test('still does not count it as a write to the site after goOffline, so only sendAttempts shows it', async ({ site }) => {
    await site.guard.goOffline();

    await site.script.send('POST', `${OTHER_ORIGIN}/report`);

    expect(site.guard.unexpectedWrites()).toEqual([]);
  });

  test('reports only the writes to the site in the error, when the page made both kinds', async ({ site }) => {
    await site.script.send('POST', `${OTHER_ORIGIN}/report`);
    await site.script.send('POST', `${WRITE_ORIGIN}/save`);

    expect(() => {
      site.guard.failOnUnexpectedWrites();
    }).toThrow(new Error(`The page tried to change data on the server. Stopped requests: POST ${WRITE_ORIGIN}/save`));
  });
});
