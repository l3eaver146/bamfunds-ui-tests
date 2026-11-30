# bamfunds.com: UI tests

UI tests for the public site https://www.bamfunds.com, written with Playwright 1.65.1 and TypeScript.
They cover the three scenarios of the take-home task: the three founders on the Leadership page,
the validation of the contact form, and two more scenarios of my own. There are 18 site tests in all.
The site is the live site of a real company, so the tests only read: the contact form is never sent.

**The saved test report of one green run:** [docs/test-report/summary/summary.md](docs/test-report/summary/summary.md)
(the Playwright HTML report of the same run is in `docs/test-report/html/`, see [Report](#report)).

**Checked end to end on 2026-11-30**, from a clean checkout on a clean machine (GitHub Actions, Ubuntu 24.04, Node.js 22.23.5):
`npm ci`, the static checks, the 366 self-tests, the 18 site tests in 3 shards, and one report built from the shards.
Every job was green, and no test needed its second attempt. The numbers are in [CI](#ci).

## Run it

You need:

- Node.js 22 (the version in `.nvmrc`; `nvm use` reads it). `package.json` also accepts `^20.19.0`, `^22.13.0` and `>=24.0.0`,
  and `.npmrc` has `engine-strict=true`, so `npm ci` stops on another version.
- Internet access: the site tests open the real site.

Install:

```bash
npm ci
npx playwright install chromium    # on Linux: npx playwright install --with-deps chromium
```

Commands, in the order a reader usually needs them:

| What | Command | What it runs |
|---|---|---|
| The site tests | `npm run test:site` | The 18 scenarios against the site, in Chromium (project `chromium`). |
| Everything | `npm test` | Both projects: 366 offline self-tests and the 18 site tests, 384 tests. |
| Smoke run | `npm run test:smoke` | The 3 tests with the tag `@smoke`: CF-01, CF-12, LD-01. |
| With a visible browser | `npm run test:headed` | The site tests in a browser window. |
| One scenario | `npx playwright test --project=chromium -g "CF-03"` | One test, found by its id. `-g "CF-1"` would also match CF-10 … CF-15. |
| The self-tests | `npm run test:self` | 366 tests of the framework, of the test data and of the models. They never open the real site. |
| Static checks | `npm run check` | Type check, ESLint, and the proof that every lint rule still fires (`npm run lint:rules`). |
| Open the report | `npm run report` | The HTML report of the last run (`test-report/html`). |

The numbers come from `npx playwright test --list`.

## Browser

Only **Chromium**, at a desktop size (`devices['Desktop Chrome']` in `playwright.config.ts`).
The task describes a hover over the "About Us" menu, and this menu exists only at a desktop size.
Firefox and WebKit were not installed and not tried. The framework has nothing that is special for Chromium,
but the e-mail cases (CF-12 … CF-14) look at what the browser itself does, so another browser would need its own runs first.

## The scenarios

The full description, with every step, every expected result and the source of every expected value,
is in [docs/test-scenarios.md](docs/test-scenarios.md).

| Task scenario | Id | What the test proves |
|---|---|---|
| 1. Founders | LD-01 | Hover over "About Us", click "Leadership": the group "Founders" shows exactly Dmitry Balyasny, Taylor O'Malley and Scott Schroeder. |
| 2. Contact form | CF-01 | An empty form shows "This field is required" under every field with a star. |
| | CF-02 … CF-05 | One required field is empty (First Name, Last Name, E-mail Address, Your Message): the error is under this field only. |
| | CF-06 | A required field with only spaces counts as empty. |
| | CF-07, CF-08 | Letters, or only two digits, in Phone Number: "Invalid phone number". |
| | CF-09 | Two different problems show two different errors, each under its own field. |
| | CF-10 | Unusual but valid values (`Anne-Marie`, `first.last+tag@example.com`, …) get no error. |
| | CF-11 | The fields without a star may stay empty. |
| | CF-12 … CF-14 | A wrong e-mail format (`not-an-email`, `@example.com`, `user@`): the browser, not the page, stops the form at the e-mail field. The tests check what the browser did (the field refused at the click, the focus on it, the wrong-format state, no error text from the page), not the words of its message. |
| | CF-15 | The error of a field goes away when the field is corrected, and the other error stays. |
| 3. Additional (mine) | LD-02 | A founder card opens the profile of this founder; "Next Profile" opens another profile that agrees with its card, "Previous Profile" returns to the founder, and "See our leaders" returns to the list. |
| 3. Additional (mine) | NW-01 | Page 2 of the news list has other articles than page 1; an article opens from it, and Back returns to page 2. |

LD-01 and CF-01 … CF-15 come from the task. LD-02 and NW-01 are the two additional scenarios.
Both go through several pages and check that the pages agree with each other.

## How a test reads

Every test is laid out as Arrange / Act / Assert. This is LD-01, the first scenario of the task
(`tests/site/leadership/founders.spec.ts`):

```ts
test(founders.title, founders.details, async ({ navigation, leadership }) => {
  // Arrange
  await navigation.openHomePage();

  // Act
  await navigation.hoverOverAboutUs();
  await navigation.openLeadershipFromAboutUsMenu();

  // Assert
  await leadership.expectFounders(FOUNDERS);
});
```

- A test calls only steps. A step is a method of a step class (`src/site/steps/`), and each step is one line of the report.
- The name of a step says what it is: `open…`, `go…`, `hover…`, `type…`, `fill` and `submit` act, `read…` reads, `expect…` checks.
  An action waits only for its own result (the menu is open, the new page has its address and heading).
  What the scenario is written to verify is always a line under `// Assert`.
- A scenario with more than one action (LD-02, NW-01, CF-15) has one Arrange and then several pairs of Act and Assert.
- `founders` is the card of the test: its id, title, suite, severity and the requirement that it covers. It stands above the test.
- The expected names (`FOUNDERS`) and the expected error texts are in `src/site/data/`, each with its source.
  The case lists of the form are in `*.cases.ts` files next to their spec.

The full rules are in [AGENTS.md](AGENTS.md) (rule 12) and in [docs/architecture.md](docs/architecture.md).

## The site is live

- **The form is never sent.** In every form test at least one field is wrong at the click on "Submit",
  and the step "Submit" takes the browser offline before the click.
- **The write guard** (`src/framework/network/write-guard.ts`) runs in every test. It stops every request that is not a read
  (not GET, HEAD or OPTIONS), whatever its address is. A stopped write to the site fails the test.
  Google Analytics requests are dropped, so a test run is not counted as a visit.
- **Low load.** Two workers by default, at most one retry of a failed site test, and CI runs one worker per machine.
- `serviceWorkers: 'block'` in the config: a service worker could send requests that the guard does not see.

## What is in the repository

```
src/framework/    the reusable core: controls, base page, step runner, report, log, data port, write guard, summary reporter
src/site/         the site: pages/, components/, steps/, data/, models/, fixtures.ts, site-info.ts
tests/site/       the 18 site tests: specs and case lists (*.cases.ts)
tests/framework/  offline self-tests of the framework
tests/site-data/  offline self-tests of the test data and of the models
lint-canaries/    code that breaks the lint rules on purpose, to prove that the rules fire
scripts/          check-lint-rules.mjs, save-report.mjs, aria-snapshot.mjs
docs/             the documents and the saved report
.claude/          the agent kit: a guide for each step of the work, a read-only reviewer, a hook and permission rules (see docs/ai-usage.md)
.github/          the CI workflow
```

The repository is bigger than 18 tests need. This is on purpose, and the two parts are easy to tell apart.
All numbers are lines of code with comments, counted with `wc -l` on 2026-11-30
(for example `find src/site/steps -name '*.ts' -exec cat {} + | wc -l`).

**What answers the task** (1 755 lines):

| Part | Path | Lines |
|---|---|---:|
| Specs and case lists | `tests/site/` | 433 |
| Step classes: actions and all the checks | `src/site/steps/` | 385 |
| Pages | `src/site/pages/` | 181 |
| Components (header, footer, cards, form, pager) | `src/site/components/` | 251 |
| Site data: the request type, builder, generator, seed, repository, error texts, the founders | `src/site/data/` | 270 |
| Models: the data read from the pages | `src/site/models/` | 84 |
| Site fixtures and site info (address, guard rules) | `src/site/fixtures.ts`, `src/site/site-info.ts` | 151 |

**What protects it:**

| Part | Path | Lines | Why it is here |
|---|---|---:|---|
| Framework core | `src/framework/` without `reporting/summary/` | 1 098 | Controls that log every action, `@step` with a screenshot per step, the test log, the data port, the write guard. |
| Summary reporter | `src/framework/reporting/summary/` | 1 161 | A Markdown report that GitHub can show, with a page per test and the step pictures. |
| Self-tests | `tests/framework/`, `tests/site-data/` | 4 547 | Prove the framework and the guard on pages that the tests build themselves, with no network. |
| Lint rules and their proof | `eslint.config.mjs`, `lint-canaries/`, `scripts/check-lint-rules.mjs` | 857 + 1 061 + 360 | The layer rules are checks, not wishes; the rules against false greens stop a step from skipping its checks and a spec from losing a test (decision 26); the canaries fail when a rule stops firing. |
| CI | `.github/workflows/ui-tests.yml` | 226 | Static checks and self-tests first, then the site tests in 3 shards, then one report. |

The reasons for each part, and what each part costs, are in [docs/decisions.md](docs/decisions.md).

## Settings

`playwright.config.ts` reads these environment variables:

| Variable | Default | What it does |
|---|---|---|
| `BASE_URL` | `https://www.bamfunds.com` | The site under test. The write guard treats this host as the site too. |
| `WORKERS` | `2` | The number of parallel workers. A whole number of at least 1; anything else stops the run with an error. |
| `DATA_SEED` | `20261128` | The start number of the random test data. A whole number of at least 0. |
| `STEP_SCREENSHOTS` | every step | `every-step` keeps a picture of every step, `failed-step` only of a failed step. Any other value stops the run with an error. |
| `CI` | not set | When set to anything other than empty, `false` or `0`: `forbidOnly` is on, and the terminal reporter is `github` instead of `list`. |

The limits are fixed in the config: 60 s per test, 10 s per `expect` and per action, 30 s per page load.
A site test that fails gets one more attempt, in a new browser. A test that passed only on that attempt is reported
as "flaky", not as "passed" (decision 16 in [docs/decisions.md](docs/decisions.md)). `--retries=0` switches the retry off.

## Report

A run writes into `test-report/` (git ignores it):

- `test-report/html/` – the Playwright HTML report. Every step of a test is a step there, with its screenshot.
  A trace and a Playwright screenshot are kept only for a failed test.
- `test-report/summary/summary.md` – the summary of the run (status, totals, Playwright, Node.js, OS, the failed and
  flaky tests, a table of all tests).
  `summary.json` has the same data for a program.
- `test-report/summary/tests/<key>.md` – a page per test, for example `chromium-LD-02.md`: the card of the test,
  every step with its status, time and picture (`tests/<key>/01.jpg`, `02.jpg`, …), and a link to the text log.
- `test-report/summary/tests/<key>/test-log.txt` – the log of the test, one line per event:
  `time | LEVEL | SOURCE | message`, where the source is `TEST`, `STEP`, `UI`, `NET` or `SQL`.

`npm run report:save` copies `html/` and `summary/` into `docs/test-report/`. It saves only a run whose `summary.json`
has the status `passed` (`--allow-failed` changes this). On GitHub the Markdown pages open as they are.
To see the saved HTML report, run `npx playwright show-report docs/test-report/html`.
The report names no folder of the computer that made it: every path in it starts at the folder `tests`
(decision 25 in [docs/decisions.md](docs/decisions.md)).

## CI

`.github/workflows/ui-tests.yml` runs on a push or a pull request to `main` (not for a change of documents only), and by hand.

1. **check**: `npm ci`, `npm run check`, Chromium, the self-tests. A broken framework stops the run before any request to the site.
2. **ui**: the site tests in 3 shards, one worker each, so at most 3 browsers visit the site at once. Each shard writes a blob report.
3. **report**: `merge-reports` builds one HTML report and one summary, shows the summary on the page of the run, and keeps `test-report/` as an artifact.

### What a real run showed

On 2026-11-30 the code of this hand-in was pushed to a private GitHub repository, and the workflow ran twice
(Ubuntu 24.04, Node.js 22.23.5, Playwright 1.65.1 with its Chromium 159). Both runs were green.

| Run | Jobs | Tests | Artifact `test-report` |
|---|---|---|---|
| On the push, 15:58 UTC. 4 min 4 s from start to end. | check 1 min 30 s; shards 1 min 12 s, 1 min 13 s and 1 min 22 s; report 15 s | 366 self-tests passed in 27.4 s. 18 site tests passed in 43.3 s: 0 failed, 0 flaky. | The HTML report with all 18 tests, and the summary: 19 pages, 121 step pictures, no broken link. |
| By hand, with `grep` = `LD-01`, 16:05 UTC. 2 min 35 s from start to end. | check 1 min 22 s; shards 50 s, 38 s and 40 s; report 14 s | 366 self-tests passed in 28.0 s. 1 site test passed, in shard 1. Shards 2 and 3 had no test, and they passed. | The HTML report and the summary of this one test. |

`gh run view` for the first run (shortened):

```text
✓ main UI tests
Triggered via push

JOBS
✓ Static checks and self-tests in 1m30s
✓ Site tests (shard 1 of 3) in 1m12s
✓ Site tests (shard 2 of 3) in 1m13s
✓ Site tests (shard 3 of 3) in 1m22s
✓ One report for all shards in 15s

ANNOTATIONS
- 366 passed (27.4s)     Static checks and self-tests
- 18 passed (43.3s)      One report for all shards

ARTIFACTS
blob-report-1   blob-report-2   blob-report-3   test-report
```

What these runs prove:

- **The repository is complete.** A machine that had nothing installed got the code, ran `npm ci` from the lock file
  and passed the type check, the lint and the proof of the lint rules. The code was written on macOS, where a file name
  with the wrong case of a letter still works. Linux would have stopped on it.
- **The suite does not depend on the author's machine.** The 18 site tests passed from a GitHub machine in another network,
  with Node.js 22 (the saved report in `docs/` was made with Node.js 25.9.0), and no test needed its second attempt.
- **The path of the report works.** Three shards wrote blob reports, and `merge-reports` built one HTML report and one summary
  from them, with the picture of every step. The reports of both runs were downloaded and opened.
- **The versions of the actions exist:** `checkout@v7`, `setup-node@v7`, `upload-artifact@v7`, `download-artifact@v8`.

Not seen in CI: a run with a failed test (the marks of the `github` reporter, the artifact `self-test-report`,
the list of failed tests in the summary) and a run for a pull request.
One difference from a local report: in the HTML report of a CI run the annotations of a test name the work folder
of the build machine (a folder under `/home/runner`), see decision 25 in [docs/decisions.md](docs/decisions.md).

## Documents

| Document | What is in it |
|---|---|
| [docs/test-scenarios.md](docs/test-scenarios.md) | The task, retold; every scenario with steps, expected results and sources; what is not tested. |
| [docs/architecture.md](docs/architecture.md) | The layers, the life of one test, the data, the report, the write guard, the lint rules. |
| [docs/decisions.md](docs/decisions.md) | Every decision with its reason, the rejected options and the cost. |
| [docs/site-map.md](docs/site-map.md) | What each page of the site showed: addresses, roles, names, counts and traps, each with a date and a source. |
| [docs/prove-it-fails.md](docs/prove-it-fails.md) | 40 mutations: every test was made to fail on purpose. |
| [docs/site-findings.md](docs/site-findings.md) | Things seen on the site while the tests were written. None of them fails a test. |
| [docs/ai-usage.md](docs/ai-usage.md) | How an AI tool was used, and the controls that kept it honest. |
| [AGENTS.md](AGENTS.md) | The rules for any AI agent in this repository. Also the short version of how tests are written here, and of how a check is kept able to fail. |

## Limits and assumptions

- One browser: Chromium. Firefox and WebKit were not tried.
- The error texts "This field is required" and "Invalid phone number" were read from the site on 2026-11-28.
  The task gives no texts. If the site changes them, the tests fail, and a person decides which side is right.
- The words of the browser bubble for a wrong e-mail are not compared. They belong to the browser and its language.
  They are written to the test log.
- LD-02 does not check the direction of "Next Profile" and "Previous Profile": the site gives no rule for the order
  (see [docs/site-findings.md](docs/site-findings.md), F-10).
- The suite does not hide a slow site. A page has 30 s to load. A failed site test gets one more attempt,
  and the report shows a test that needed it as "flaky", not as "passed" (decision 16 in [docs/decisions.md](docs/decisions.md)).
  On the evening of 2026-11-29, when the suite had no retry yet, the site answered slowly, and one of its two server
  addresses was several times slower than the other (the home page: about 28 s against about 4 s). Three runs had 19 failures:
  18 were a page load of more than 30 s in the step "Open the home page", and 1 was a click that got its page after more than 10 s.
  These runs are the reason for the one retry. A retry does not promise a green run on such an evening.
- The saved report is from the run of 2026-11-30 15:26 UTC, made with the code as it is handed in:
  18 passed in 42.2 s, and no test needed its second attempt.
- CI: two runs on 2026-11-30, both green (see [CI](#ci)). A run with a failed test and a run for a pull request were not seen there.
- Node.js 22 is the reference version (`.nvmrc`, and CI). The saved report was made on macOS with Node.js 25.9.0.
  The CI runs used Node.js 22.23.5 on Linux.
