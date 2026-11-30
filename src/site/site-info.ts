import type { WriteGuardRules } from '@framework';

/** The address of the site under test. */
export const SITE_URL = 'https://www.bamfunds.com';

/**
 * The cookie that the site sets when a visitor clicks "I understand" in the cookie notice.
 * The tests start with it, so the notice does not cover a part of the page.
 */
export const COOKIE_NOTICE_ACCEPTED = { name: 'bamfunds_cookie_consent', value: 'true' } as const;

/**
 * The pattern for every address of one origin. An origin is a scheme and a host, for example `https://www.bamfunds.com`.
 * In a pattern a dot means "any character", so the special characters of the origin are escaped first.
 */
function addressesOf(origin: string): RegExp {
  const escaped = origin.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
  return new RegExp(`^${escaped}/`);
}

/**
 * What the write guard must know about the site at the address `siteUrl`.
 * The rules for other hosts are full hosts and paths that were seen in the network log of the site on 2026-11-28.
 */
export function siteWriteGuardRules(siteUrl: string): WriteGuardRules {
  return {
    site: [
      // The site and its subdomains.
      /^https:\/\/([\w-]+\.)*bamfunds\.com\//,
      // The environment that the tests run against, when `BASE_URL` points at another host.
      addressesOf(new URL(siteUrl).origin),
    ],
    telemetry: [
      // Google Analytics: the script and its reports. A test run must not be counted as visitors.
      /^https:\/\/www\.google-analytics\.com\//,
      // The usage report of reCAPTCHA.
      /^https:\/\/www\.google\.com\/recaptcha\/api2\/clr\?/,
      // The report address of Google scripts on the Contact Us page. Seen in 2 of 51 runs of the form tests (2026-11-28/29).
      /^https:\/\/csp\.withgoogle\.com\//,
      // The YouTube player on the news pages reports to its own servers. Seen in the log of NW-01 on 2026-11-29.
      /^https:\/\/www\.youtube\.com\/api\/stats\//,
      // The same player: its event log. Seen in the log of NW-01 on 2026-11-29.
      /^https:\/\/www\.youtube\.com\/youtubei\/v1\/log_event/,
      // The same player: a Google service that it calls. Seen in the log of NW-01 on 2026-11-29.
      /^https:\/\/jnn-pa\.googleapis\.com\//,
    ],
    pageLoad: [
      // The Contact Us page asks reCAPTCHA for a token when it loads (one `reload` request).
      // By how reCAPTCHA works, a send calls `execute()`, which makes one more `reload` request.
      // That second request was never seen here, because the tests never send the form.
      /^https:\/\/www\.google\.com\/recaptcha\/api2\/reload\?/,
    ],
  };
}

/** The parts of the site that tests are grouped by. The value is the tag without `@`. */
export const Area = {
  leadership: 'leadership',
  contactForm: 'contact-form',
  news: 'news',
} as const;

/** The people who own the tests. */
export const Owner = {
  vladislavPraskov: 'Vladislav Praskov',
} as const;
