# Decisions

The choices that shape this project, why they were made, and what was rejected.
Where a choice costs something, the cost is written down too. How the parts work is in [architecture.md](architecture.md).

## 1. Four layers, and fixtures as the composition root

- **Decision:** test → step class → page or component → control. Fixtures create and connect all the objects.
- **Why:** each layer has one job, so a change of the site touches pages and components, and a change of a scenario touches steps and specs.
- **Rejected:** page objects with assertions inside; helpers as free functions.
- **C# relative:** constructor injection with a DI container. Playwright fixtures do the job of the container, with a scope per test.
- **Where:** `src/framework/fixtures.ts`, `src/site/fixtures.ts`.

## 2. Expectations only in step classes

- **Decision:** every `expect` of a scenario is in a step class, with a message. Pages and components have no `expect`; they may throw when they cannot read what they need.
- **Why:** the author's choice. A spec stays a list of user actions and reads like the task.
- **Rejected:** `expect` in specs.
- **Where:** `src/site/steps/`; ESLint forbids `expect` in specs, pages and components.

## 3. The `@step` decorator and the step runner

- **Decision:** every public method of a step class has `@step(title)`. It runs the method inside `TestReport.step`.
- **Why:** every step then gets a line in the log, a `test.step` in the HTML report and a screenshot, and nobody can forget one.
- **Rejected:** `test.step(...)` written by hand in every method: easy to forget, and noise.
- **C# relative:** an attribute with an interceptor.
- **Where:** `src/framework/reporting/step.ts`, `src/framework/reporting/test-report.ts`.

## 4. The Playwright HTML report and an own summary reporter

- **Decision:** the HTML report of Playwright, plus `SummaryReporter`, which writes Markdown and JSON.
- **Why:** the author's choice. GitHub shows Markdown as a page, so the report can be read in the repository, and the same file is the step summary of CI.
- **Rejected:** Allure: one more dependency, and GitHub cannot show an Allure report in the repository.
- **Cost:** the reporter uses one private Playwright option, `_mode`, to see `--list`. A comment names it and says what happens if it is renamed.
- **Where:** `src/framework/reporting/summary/`.

## 5. One log line format

- **Decision:** `time | LEVEL | SOURCE | message`, one entry per line. The report object goes into pages and step classes through the constructor.
- **Why:** a person can read the log, and a script can parse it. `formatLogLine` and `parseLogLine` are self-tested as a round trip.
- **Where:** `src/framework/reporting/log-line.ts`, `src/framework/reporting/test-log.ts`.

## 6. Test data through a data layer shaped like SQL

- **Decision:** `SqlClient` port → `StubSqlClient` (wrapped by `LoggingSqlClient`) → `ContactRequestSeed` → `ContactRequestRepository` with a `RowReader` → the typed `ContactRequest` → the immutable `ContactRequestBuilder` on Faker.
- **Why:** the framework is built as the base of a real project, where test data comes from a database. The port is the seam: a real client replaces the stub in one line of the fixtures, and no test changes.
- **Honest cost:** about 190 lines (the SQL part of `src/framework/data/` and the seed and repository in `src/site/data/`), plus their self-tests. The 18 site tests could live without them.
- **Rejected:** presets in the builder only. That is simpler, and it would be the right choice if the suite stayed this small. An independent review called this layer more than the task needs. It stays on purpose.
- **C# relative:** a repository over an `IDbConnection`, with a fake connection in tests.
- **Where:** `src/framework/data/`, `src/site/data/`.

## 7. A data seed per test

- **Decision:** the seed of a test is an FNV-1a hash of the run seed (`DATA_SEED`) and the title path of the test.
- **Why:** every test gets its own number from a hash of its name, so two tests get different data in practice. A repeat of the same test gets the same data on purpose, on any machine and with any number of workers.
- **Where:** `src/framework/data/test-seed.ts`; the report shows the seed as the annotation `data-seed`.

## 8. Many inputs, one behaviour: a list of cases

- **Decision:** the cases are data in `*.cases.ts`, and the spec has one loop.
- **Why:** no copy-paste of tests, and a reader sees all the cases in one table.
- **C# relative:** `[TestCaseSource]` in NUnit.
- **Where:** `tests/site/contact-form/contact-form.cases.ts`.

## 9. The write guard, with two locks

- **Decision:** lock 1 stops every request that is not a read, whatever its address. Lock 2 takes the browser offline before the click on "Submit". The rules `site`, `telemetry` and `pageLoad` only say what a stopped request means.
- **Why:** the site is live, and a test must not change anything on it.
- **History of the policy:**
  1. At first every stopped write failed the test.
  2. Then CF-08 and CF-11 failed in 2 of 51 runs of the form tests (2026-11-28/29): a Google script posted a report to `csp.withgoogle.com`. NW-01 failed on the requests of the embedded YouTube player. So the policy changed: only a write to the site's own addresses fails the test at teardown, and a write to another host is a log line.
  3. A review found that this change opened a hole after `goOffline()`: a form that posts to another host would not be seen. So after `goOffline()` every stopped write counts as an attempt to send, whatever its address. The known third-party reports went into the `telemetry` rule.
- **Limit:** a GET request or a WebSocket that carries data is not seen by lock 1. Only after `goOffline()` does lock 2 stop it.
- **Where:** `src/framework/network/write-guard.ts`, `src/site/site-info.ts`, `tests/framework/network/write-guard.spec.ts`.

## 10. The contact form is never sent

- **Decision:** in every form test at least one field is wrong when "Submit" is clicked, and the browser is offline before the click.
- **Why:** a sent form would reach real people. "Nothing was sent" is proven by the offline self-tests of the guard, never by sending.
- **Where:** `ContactFormSteps.submit()` and `expectNotSent()` in `src/site/steps/contact-form-steps.ts`.

## 11. A wrong e-mail format: the browser stops the form, not the page

- **Decision:** the field is `<input type="email">`, so the browser refuses the value. CF-12 … CF-14 check: exactly one `invalid` event on the e-mail field at the click, the focus on the field, `typeMismatch` is true, the browser has a message, the page shows no error text of its own, nothing was sent.
- **Why:** this is what the site really does, and these facts can be checked in a stable way.
- **Rejected:** comparing the Chromium en-US text of the bubble. It belongs to the browser and its language, and it would tie the test to one browser build. The text is written to the test log.
- **Where:** `ContactFormSteps.expectBrowserRejectedEmail()`, `TextInput.validity()` and `TextInput.startCountingInvalidEvents()`.

## 12. The error texts of the page come from the site, with a date

- **Decision:** "This field is required" and "Invalid phone number", as seen on the site on 2026-11-28.
- **Why:** the task asks for "correct error messages" but gives no texts.
- **Where:** `src/site/data/error-texts.ts`.

## 13. Every scenario starts like a visitor

- **Decision:** each test opens the home page and then uses the header or the footer.
- **Why:** the task names these paths (the hover over "About us", the footer link "Contact Us").
- **Cost:** one extra page load per test.

## 14. The cookie notice

- **Decision:** a cookie is set before the test, so the banner does not cover the page.
- **Why:** the banner is a notice only (see F-6 in [site-findings.md](site-findings.md)); clicking it in every test adds nothing.
- **Where:** `storageState` in `playwright.config.ts`, `COOKIE_NOTICE_ACCEPTED` in `src/site/site-info.ts`.

## 15. Google Analytics requests are dropped

- **Decision:** the `telemetry` rule drops them, whatever their method.
- **Why:** a test run must not show up in the statistics of a real site.

## 16. One retry for a site test, never a silent one; the time limits are set once

- **Decision:** `retries: 1` for the project `chromium` (the site tests), `retries: 0` for the self-tests.
  60 s per test, 10 s per `expect` and per action, 30 s per page load. All of it is in `playwright.config.ts`.
- **Why one retry:** the site is live, and a page load can be slow for a reason that no test controls.
  On the evening of 2026-11-29 three runs had 19 failures. None was a bug of a test, and none was a problem of a page:
  18 were a page load of more than 30 s, and 1 was a click that got its page after more than 10 s.
  The site answered from two server addresses, one of them several times slower, and a browser keeps the address it got.
  After a failed test Playwright starts a new worker with a new browser. It asks for the address again and can get the fast one.
- **Why it hides nothing:** a test that passed only on its second attempt has the status "flaky", not "passed".
  The summary counts it and lists it under "Failed and flaky tests", with the error of the failed attempt and "Retries: 1".
  The HTML report has both attempts, with the trace of the failed one. A person reads it and gives the failure a class
  (`.claude/skills/bam-triage-failure/SKILL.md`).
- **What stays forbidden:** to raise the retries or a limit to make one test pass, and a retry inside a spec
  (`describe.configure`; lint stops it). A new or changed test must pass 5 times in a row with `--retries=0`.
- **Rejected:** longer limits. A page of the site normally loads in about 4 s, so 30 s is already 7 times more.
  To cover a load of 28 s, a page load would need about 60 s and a test 2 to 3 minutes. A real hang would then be seen
  that much later, and a longer `expect` limit would make every check slower to fail.
- **Honest cost:** a real flake of a test gets a second chance too. The report shows it, but the run is green.
  On the page of a flaky test in the summary, the steps, the pictures and the log are those of the last attempt;
  only the error is from the failed one. And one retry does not promise a green run on a slow evening:
  the new browser can get the slow address again.
- **History:** until 2026-11-30 the value was 0 for every project.
- **Where:** `playwright.config.ts`; the status "flaky" in `src/framework/reporting/summary/`.

## 17. Parallel runs

- **Decision:** tests are independent (own context, own objects, own data, no statics, no module state), `fullyParallel: true`, 2 workers by default (`WORKERS`). CI: static checks and self-tests first, then 3 shards with blob reports, then a merge job.
- **Why:** low load on a real site, and a suite that can grow.
- **Honest cost:** for 18 tests one CI job would be faster. The shards show the path to scale out.
- **Verified on 2026-11-30:** two runs on GitHub (a private repository), both green. On a push: the static checks and 366 self-tests,
  then 18 site tests in 3 shards (18 passed, 0 flaky, 43.3 s), then one report from the three blob reports.
  By hand with `grep` = `LD-01`: one shard ran the test, the two shards with no test passed, and the report was built.
  The versions of the actions exist. Not seen there: a run with a failed test, and a run for a pull request.
- **Where:** `playwright.config.ts`, `.github/workflows/ui-tests.yml`, `playwright.merge.config.ts`.

## 18. One browser: Chromium

- **Decision:** the project `chromium`, with `devices['Desktop Chrome']`.
- **Why:** the hover menu exists only at a desktop size, and the e-mail cases look at browser behaviour, so each new browser needs its own runs first.
- **Not done:** Firefox and WebKit were not installed or tried.

## 19. ESLint guards the architecture

- **Decision:** layer rules decide who may import whom, and where `expect`, `new`, `page` and locators are allowed. `lint-canaries/` and `scripts/check-lint-rules.mjs` prove that every rule still fires.
- **Why:** a rule in a document is a wish; a rule in the linter is a check. A canary fails when somebody quietly weakens a rule.
- **Known hole:** the raw-locator rule cannot see a template literal with an expression. It is used once, in `LeadershipPage`, with a comment.
- **Where:** `eslint.config.mjs`, `lint-canaries/README.md`.

## 20. Where an expected value may come from

- **Decision:** the task; the site, written down with a date; or another view of the same record (a card and its profile, a news card and its article).
- **Why:** a test checks the site against a source, never against itself. "What the site shows today" is never a source without a note.
- **Where:** [test-scenarios.md](test-scenarios.md), section "Where an expected value may come from".

## 21. Tags and a card for every test

- **Decision:** `scenario({...})` takes id, title, suite, severity, area, owner and requirement, and makes the tags and annotations.
- **Why:** `--grep @smoke` picks tests, and the report shows who owns a test and which requirement it covers.
- **Where:** `src/framework/meta/scenario.ts`.

## 22. Node.js version

- **Decision:** `.nvmrc` says 22. It is the reference version, the same as in CI on Ubuntu.
- **Note:** the saved report was made on macOS with Node.js 25.9.0, which `package.json` also accepts (`>=24.0.0`).

## 23. Self-tests are offline

- **Decision:** `tests/framework/` and `tests/site-data/` are offline self-tests (project `self-test`). `tests/site/` is the only folder that opens the site.
- **Why:** the framework and the guard can be checked often, with no load on the site and no dependency on it.
- **Rule:** a change in `src/framework/`, in `src/site/data/` or in a model with logic of its own (`src/site/models/`) and its self-test
  are one change (`AGENTS.md`, "A change in the framework").
  No tool checks this: a green run says only that the old self-tests still pass. The reviewer checks it.

## 24. LD-02 does not check the direction of "Next Profile" and "Previous Profile"

- **Decision:** LD-02 checks that each link leads to another profile (not to the page itself), that the address is the one written in the link, that the opened page agrees with the card of that address, and that "Previous" after "Next" returns to the start. It does not check that "Next" goes forward in the list.
- **Why:** a mutation check showed that the two locators can be swapped and the test stays green. The site gives no rule for the order (see F-10 in [site-findings.md](site-findings.md)), so a direction check would only copy what the site does today.
- **Where:** the steps `expectNotProfileOf` and `expectProfileOf` in `src/site/steps/leader-profile-steps.ts`, as lines of the test
  in `tests/site/leadership/leader-profile.spec.ts`; [prove-it-fails.md](prove-it-fails.md), "Mutations that survived".
  The title of the test says what it proves: the links lead to profiles that agree with their cards. It does not say "the right people".

## 25. The report names no folder of the computer that made it

- **Decision:** an `auto` fixture (`reportWithoutLocalPaths`) changes the full path of the spec file in every annotation of a test to a path from the folder `tests`.
- **Why:** Playwright stores the place where an annotation was written, and the HTML report keeps the full path (seen with Playwright 1.65.1). A check of the saved report before hand-in found the path of the project folder on the author's computer 162 times. Every other path in the report already starts at the folder `tests`.
- **Limit:** this holds for a report that the run itself writes, like the saved one. In CI the shards write blob reports,
  and `merge-reports` makes the path full again, from the work folder of the build machine, a folder under `/home/runner`
  (seen in the artifact of the run of 2026-11-30, in 54 annotations).
  It names a machine of GitHub and no person, so nothing was changed for it.
- **Rejected:** rewriting the saved HTML file in `scripts/save-report.mjs` (the data is a zip inside the page, so the script would need its own zip reader and writer); saving only the Markdown summary (the HTML report is the one that most people know).
- **Where:** `src/framework/reporting/annotation-paths.ts`, `src/framework/fixtures.ts`; self-tests in `tests/framework/reporting/annotation-paths.spec.ts` and `tests/framework/fixtures/framework-fixtures.spec.ts`.

## 26. Three guards against a test that is green and checks nothing

- **Decision:** lint forbids, in step classes and specs, every way to catch or drop an error (`try/catch`, `.catch(…)`, `.then(…)`,
  `Promise.allSettled`, `Promise.any`, `Promise.race`). In a step class it also forbids every branch, every early exit
  (`while`, `do`, `break`, `continue`, a bare `return;`, a `return` inside a loop) and an `expect` without a message.
  In a spec it forbids what removes a test or lets it fail (a branch or a `filter` around the tests, `test.fail`, `test.slow`,
  `test.setTimeout`, `describe.configure`). The type check refuses unreachable code.
  Where lint cannot see, a catalogue of 18 patterns (FG-01 … FG-18) is the checklist of the author and of the independent reviewer:
  for every `expect…` method they name the line that fails, every way around it, and the source of the expected value.
  What reading cannot show, a mutation shows.
- **Why:** the author named two cases. A check method starts with `if (actual == null) return;`, so its assertions never run.
  A `try/catch` handles the error of a check, so the method ends in the usual way. In both cases the report shows a green step.
  A rule in a document does not stop this; a rule in the linter does, but only for the forms that a rule about syntax can describe.
- **What lint does not see.** Each form was given to ESLint on 2026-11-29, as a step class, a component and a spec of this project.
  The first rules were silent on `while`, `break`, `continue`, a bare `return;`, `.then(ok, fail)`, `Promise.allSettled`, `test.fail`
  and a `filter` on a case list. These became rules on the same day, each with a canary. ESLint is still silent on
  a loop of checks over an empty list; an expected value that is read from the page; a `filter` inside a case list file;
  and every caught error or default value in a page, a component, a model or a control.
  So these layers have a rule of their own: a reader throws when it cannot read. And a list that a check walks through
  gets a type or a model with no empty value: `ExpectedErrors`, `ExpectedNames`, `ArticleListing`.
- **Rejected:** the same lint rules below the step classes. A component may choose an action from the test data
  (`ContactForm.fill()` leaves a field untouched when its value is empty), and the step runner needs `try` to log a failed step
  and throw the error again (`TestReport.step`). Also rejected: a language model as a check in CI. The suite must run with no AI tool and no API key.
- **Cost:** two behaviours need two step methods and two case lists (`expectErrors()` and `expectBrowserRejectedEmail()`),
  because a step cannot branch. The hunt takes time for every new step, and it is done by a person or an agent, so it can miss something.
  The catalogue must be corrected when a lint rule changes.
- **Where:** `eslint.config.mjs` (`FALSE_GREEN_SYNTAX`, `NO_BRANCHES_IN_STEPS`, `NO_EARLY_EXIT_IN_STEPS`, `EXPECT_NEEDS_MESSAGE`,
  `NO_TEST_SELECTION`, `NO_TEST_MARKS`) with the canaries in `lint-canaries/src/site/steps/bad-steps.ts` and
  `lint-canaries/tests/site/bad-test-body.spec.ts`; `allowUnreachableCode` in `tsconfig.json`; `AGENTS.md`, "A check must be able to fail";
  `.claude/skills/bam-false-greens/` (the catalogue, the search script, the author's gate); `.claude/agents/test-reviewer.md` (the reviewer's hunt).

## 27. A test reads as Arrange / Act / Assert, and no check hides in an action

- **Decision:** the body of a test has three parts, each under its mark: `// Arrange` (the test data and the way to the page),
  `// Act` (the action under test) and `// Assert` (the `expect…` steps). A scenario with more than one action (LD-02, NW-01, CF-15)
  has one Arrange and then one Act / Assert pair for each thing the visitor does. A step that is not named `expect…` waits only
  for its own result: the page or the state that it leads to. What the scenario verifies is a step named `expect…`,
  so every check is a line of the test.
- **Why:** a person who reads only the spec must see what the test does and what it checks. Until 2026-11-30 two steps of NW-01 did both:
  `openFirstArticle` also checked the title of the article, and `goBackToPage` also checked the page of the list.
  The title of the test says "the Back button returns to page 2", and no line of the test said where this was checked.
- **What changed on 2026-11-30:** `openFirstArticle` and `expectArticleOf`, `goBack` and `expectListOnPage` took the place of the two steps.
  `nextProfile` and `previousProfile` became `openNextProfile` and `openPreviousProfile`: an action is named with a verb.
  An independent review of the same day found two more checks of a scenario inside an action, and both became lines of the test.
  `goToPage` no longer checks the address: `expectAddressOfPage(2)` does. The shared code of the two profile links no longer refuses
  a link to the page itself: `expectNotProfileOf(founder)` after "Next Profile" does, and after "Previous Profile" the old line
  `expectProfileOf(founder)` already did. `openAllLeaders` became `openLeadershipPage`, and LD-02 names its founder (`DMITRY_BALYASNY`).
  No check was removed. Every moved check and the new step were proven by a mutation on the same day (`prove-it-fails.md`).
- **Where test data lives**, decided on the same day. Shared data and every expected text or name are in `src/site/data/`, each with its source:
  `founders.ts` moved there from the folder of the specs. A list of cases is in `*.cases.ts` next to its spec.
  The card of a single test stands above the test: the card of CF-15 moved from the case list to the spec.
- **Rejected:** one test for each Act / Assert pair. Each pair starts where the pair before it ended, and four tests in the place of LD-02
  would load the pages of a live site four times. Also rejected: `test.step('Arrange', …)` around each part. A step is a method
  of a step class (lint), and a wrapper would add a level to the code and to the report for three words.
- **Cost:** three comment lines in every test, and nine in the longest one. An action that waits for an address and a check that starts
  with the same address say one thing twice (`openFounderProfile` and `expectProfileOf`, `openFirstArticle` and `expectArticleOf`).
  A link to the page itself is now found after the click, by a check that waits 10 s, and not before the click.
- **C# relative:** the same three comments in an NUnit or xUnit test.
- **Where:** the four specs in `tests/site/`; `AGENTS.md`, rule 12; `src/site/steps/news-steps.ts`.
