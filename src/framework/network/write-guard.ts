import type { BrowserContext, Request, Route } from '@playwright/test';
import type { Logger } from '../reporting/logger';

/** A request that the guard stopped before it left the browser. */
export interface BlockedRequest {
  readonly method: string;
  readonly url: string;
}

/** What the guard must know about the site under test. The site layer gives these rules. */
export interface WriteGuardRules {
  /**
   * The addresses that belong to the site under test: its own hosts, and every service that keeps its data.
   * A stopped write to one of them fails the test, because the test made the site try to change data.
   *
   * Before `goOffline()`, a stopped write to any other address is only written to the log. A video player or
   * a captcha that a page shows reports to its own server at any moment, and such a report says nothing about
   * the site under test.
   *
   * After `goOffline()`, every stopped write counts as an attempt to send, whatever its address is:
   * nobody can know for sure to which address a form posts its data.
   */
  readonly site: readonly RegExp[];
  /**
   * Analytics and other reports that a page sends on its own.
   * They are stopped whatever their method is, and they never count as an error:
   * a test run must not show up in the statistics of a real site.
   */
  readonly telemetry: readonly RegExp[];
  /**
   * Write requests that are normal while a page loads, but mean "the page is sending" after `goOffline()`.
   * For example the request for a reCAPTCHA token.
   */
  readonly pageLoad: readonly RegExp[];
}

/** The part of the guard that a step class needs around a risky click. */
export interface NetworkLock {
  /**
   * The write requests of the `pageLoad` rules that the page has made by itself, before `goOffline()`.
   * A step waits for them before the click: after that, a new request of this kind can come only from the click.
   */
  pageLoadWrites(): readonly BlockedRequest[];
  goOffline(): Promise<void>;
  /**
   * The requests that show that the page tried to send: every write request that was stopped after `goOffline()`,
   * whatever its address is. Requests of the `telemetry` rules are dropped before and are never in this list.
   */
  sendAttempts(): readonly BlockedRequest[];
}

/** Requests with these methods only read data. */
const READ_METHODS: ReadonlySet<string> = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Protects a live site from the tests.
 *
 * Lock 1, always on: every request that can change data (anything that is not a read) is stopped
 * before it leaves the browser, whatever its address is.
 * Lock 2, on demand: `goOffline()` takes the browser offline before a risky click.
 *
 * The rules do not open any lock. They only say what a stopped request means:
 * a write to the site fails the test, a write to another site is a line in the log.
 * After `goOffline()` every stopped write is an attempt to send, whatever its address is.
 *
 * Limit: a GET request or a WebSocket that carries data is not seen by lock 1. Only after `goOffline()` does lock 2 stop it.
 */
export class WriteGuard implements NetworkLock {
  private readonly blocked: BlockedRequest[] = [];
  private offlineSince: number | undefined;

  constructor(
    private readonly context: BrowserContext,
    private readonly rules: WriteGuardRules,
    private readonly log: Logger,
  ) {}

  /** Switches lock 1 on for every page of the browser context. */
  async start(): Promise<void> {
    await this.context.route('**/*', (route, request) => this.handle(route, request));
  }

  /** Switches lock 2 on: from now on no request can reach any server. */
  async goOffline(): Promise<void> {
    await this.context.setOffline(true);
    this.offlineSince = this.blocked.length;
    this.log.info('The browser is offline now');
  }

  pageLoadWrites(): readonly BlockedRequest[] {
    return this.blocked.slice(0, this.offlineSince).filter((request) => this.isPageLoadWrite(request));
  }

  sendAttempts(): readonly BlockedRequest[] {
    if (this.offlineSince === undefined) {
      throw new Error(
        'WriteGuard.sendAttempts() needs goOffline() first: only after it every stopped write of the page, to any address, is an attempt to send.',
      );
    }
    return this.blocked.slice(this.offlineSince);
  }

  /** The stopped writes to the site that the `pageLoad` rules do not explain. */
  unexpectedWrites(): readonly BlockedRequest[] {
    return this.blocked.filter((request) => this.isSiteWrite(request) && !this.isPageLoadWrite(request));
  }

  /** Throws when the test made the site try to change data. A fixture calls this when the test ends. */
  failOnUnexpectedWrites(): void {
    const writes = this.unexpectedWrites();
    if (writes.length > 0) {
      const list = writes.map((request) => this.shown(request)).join(', ');
      throw new Error(`The page tried to change data on the server. Stopped requests: ${list}`);
    }
  }

  /**
   * Decides what happens to one request of the browser.
   * A read goes on with `fallback`, not with `continue`: so other routes of a test can handle the request too.
   */
  private async handle(route: Route, request: Request): Promise<void> {
    const stopped: BlockedRequest = { method: request.method(), url: request.url() };
    if (this.matchesAny(this.rules.telemetry, stopped.url)) {
      this.log.info(`Dropped a telemetry request: ${this.shown(stopped)}`);
      await route.abort('blockedbyclient');
      return;
    }
    if (READ_METHODS.has(stopped.method)) {
      await route.fallback();
      return;
    }
    this.blocked.push(stopped);
    this.writeToLog(stopped);
    await route.abort('blockedbyclient');
  }

  /**
   * A warning is only for a request that somebody must look at. An expected request is a plain line.
   * After `goOffline()` every stopped write is an attempt to send, so it is always a warning.
   */
  private writeToLog(stopped: BlockedRequest): void {
    if (this.offlineSince !== undefined) {
      this.log.warn(`Stopped a write request: ${this.shown(stopped)}`);
    } else if (this.isPageLoadWrite(stopped)) {
      this.log.info(`Stopped a page-load write request: ${this.shown(stopped)}`);
    } else if (this.isSiteWrite(stopped)) {
      this.log.warn(`Stopped a write request: ${this.shown(stopped)}`);
    } else {
      this.log.info(`Stopped a write request to another site: ${this.shown(stopped)}`);
    }
  }

  private isSiteWrite(request: BlockedRequest): boolean {
    return this.matchesAny(this.rules.site, request.url);
  }

  private isPageLoadWrite(request: BlockedRequest): boolean {
    return this.matchesAny(this.rules.pageLoad, request.url);
  }

  /** Uses `search`, which gives the same answer every time, also for a pattern with the `g` flag. */
  private matchesAny(patterns: readonly RegExp[], url: string): boolean {
    return patterns.some((pattern) => url.search(pattern) !== -1);
  }

  /** A request for the log and for an error: without the query, which can be long and can hold typed data. */
  private shown(request: BlockedRequest): string {
    const url = new URL(request.url);
    return `${request.method} ${url.origin}${url.pathname}`;
  }
}
