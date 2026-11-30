# AGENTS.md

Rules for any AI coding agent that works in this repository (Claude Code, Copilot, Codex, Cursor).
People can read it too: it is the short version of how tests are written here.

## Project

UI tests for the public site https://www.bamfunds.com, written with Playwright and TypeScript.

- The task text is the specification. It is retold in `docs/test-scenarios.md`, together with every scenario and its expected result.
- The site is a **live production site of a real company**. Read the section "Safety" before you run anything.
- The suite needs no AI tool and no API key. It only needs Node.js, Chromium and the site.

## Commands

| What | Command |
|---|---|
| Install | `npm ci`, then `npx playwright install chromium` |
| Type check, lint, and the proof that every lint rule still fires | `npm run check` |
| Only the proof that every lint rule still fires | `npm run lint:rules` |
| Tests of the framework, of the test data and of the models (offline) | `npx playwright test --project=self-test` |
| Tests of the site | `npx playwright test --project=chromium` |
| One scenario | `npx playwright test --project=chromium -g "CF-03"` |
| Smoke run | `npm run test:smoke` |
| Stability check of one scenario | `npx playwright test --project=chromium -g "CF-03" --repeat-each=5 --retries=0` |
| Count the site tests (opens no page) | `npx playwright test --project=chromium --list` |
| Open the last report | `npm run report` |
| See a page as roles and names | `node scripts/aria-snapshot.mjs /contact-us` |
| List the places where a check could be skipped (reads files only) | `bash .claude/skills/bam-false-greens/scripts/suspects.sh` |

## Layout

| Path | What is inside |
|---|---|
| `src/framework/` | The reusable core: controls, base page, step runner, report, log, data access, write guard. It knows nothing about the site. |
| `src/site/` | The site: `components/`, `pages/`, `steps/`, `data/`, `models/`, `fixtures.ts`, `site-info.ts`. |
| `tests/site/` | The specs, in one folder per area, with their case lists (`*.cases.ts`). |
| `tests/framework/`, `tests/site-data/` | Offline tests of the framework, of the test data and of the models. |
| `lint-canaries/` | Files that break the lint rules on purpose. They prove that the rules work. |
| `docs/` | `architecture.md`, `decisions.md`, `test-scenarios.md`, `site-map.md`, `prove-it-fails.md`, `site-findings.md`, `ai-usage.md`, the saved test report. |
| `.claude/` | The agent kit: a guide for each step of the workflow (`skills/`), the reviewer (`agents/`), a hook and the settings. |

`docs/architecture.md` explains every layer. Read it before you add a control, a page, a step or a test.
`docs/site-map.md` says what each page of the site showed, and when. Read it before you write a locator.

## The layers, in five lines

1. A **test** is a list of calls to step objects, laid out as Arrange / Act / Assert (rule 12). It has no locator, no `expect`, no `new` and no `page`.
2. A **step class** holds actions and checks in the words of a user. Every public method has `@step(...)`.
   **The expectations of a scenario live in step classes**, each with a message that says what must be true.
   A step does the same thing on every run: it has no branch and it catches no error.
3. A **page** and a **component** say where things are. They build controls from locators. They have no `expect`.
   They throw an error when they cannot read what they need. They never return a default in its place.
4. A **control** wraps one element (button, link, text input, dropdown, hover menu, list of items) and logs every action.
5. **Fixtures** are the only place that creates pages, step objects and data sources (`src/framework/fixtures.ts`, `src/site/fixtures.ts`).
   A page builds its own controls and components.

ESLint checks these rules (`eslint.config.mjs`). When a rule stops you, change the code, not the rule.

## Rules for tests

1. **The task decides what is correct, not the site.** Every expected value has a source: the task text,
   or a text that was seen on the site and is written down with its date. If the site does something else, the test fails.
   Never change an expectation to match what the site does today.
2. **Checks say something.** Check the exact text, count or state. A check that is already true before the action proves nothing.
   A check has two sides when it can: what must be there, and what must not be there.
3. **Locators** follow what a user sees: `getByRole`, `getByLabel`, `getByPlaceholder`, `getByText`.
   A CSS selector needs a comment that says why nothing else works.
4. **Waiting.** Use assertions that wait on their own: `await expect(control.locator, '…').toHaveText(…)`,
   or `await expect.poll(() => …, '…')` for a state that is not in the page. No `waitForTimeout`, no `networkidle`, no `force: true`.
5. **Independent tests.** A test gets its own browser context, its own objects and its own data.
   It passes alone, in any order and in parallel. No `static`, no module-level state, no shared variables.
6. **Test data** comes from the data layer: `contactRequests.getByDataSet(…)` gives a typed object,
   and the test changes it with the builder (`contactRequestBuilder.from(valid).withEmpty('email').build()`).
   Random values come from a seed, so a failed test can be repeated with the same data.
   Shared data and every expected text or name live in `src/site/data/`, each with its source (`error-texts.ts`, `founders.ts`).
   The one value that makes a case special (`'abc'` in the phone field) is written in the case.
   What a page object needs to find its page and its controls (the address, the heading, the names of links and fields)
   is a part of the page object, with its source in `docs/site-map.md`. It is not test data.
7. **Many inputs, one behaviour** is a list of cases (`*.cases.ts`) and one loop in the spec. No copy-paste of tests.
8. **Every test has a card**: id, title, suite, severity, area, owner, requirement (`scenario({...})`).
   The card of a single test stands above the test, in the spec. The card of a case is a part of the case, in its `*.cases.ts`.
9. **No flake hiding.** No sleeps, and never raise a time limit or the number of retries to make one test pass.
   The limits and the one retry of a site test are set once, for a public site, in `playwright.config.ts`.
   A test that needed its second attempt is reported as "flaky", not as "passed". It has a cause: find it.
10. **Known site problems stay visible.** They go to `docs/site-findings.md`. No `test.skip`, no `test.fixme`.
11. **Comments.** No step-by-step comments inside a method. Write a doc comment only on a class or method whose purpose or reason the code cannot say itself.
    The three marks of rule 12 are the only comments inside a test.
12. **Arrange / Act / Assert.** The body of a test has three parts, each under its mark: `// Arrange` (the test data and the way to the page),
    `// Act` (the action under test) and `// Assert` (the `expect…` steps). A scenario with more than one action (LD-02, NW-01, CF-15)
    repeats Act and Assert, one pair for each thing the visitor does. A read of what the action gave
    (`const secondPage = await news.readArticles()`) belongs to its Act. No check hides in an action: a step that is not named `expect…`
    waits only for its own result, the state that the action leads to (the open menu, the address and the heading of the new page).
    What the scenario is written to verify is an `expect…` line of the test.
    An `expect…` step changes nothing. It may scroll to the thing that it checks, so that the picture of the step shows it.

## A check must be able to fail

A green test proves something only if it could have been red. A test that passes while its checks did not run
is worse than a red test: it tells everybody that all is well.

Ask three questions about every `expect…` method. **Kill line:** the behaviour is broken; which line goes red?
**Ways around it:** can the method end before that line, or run it zero times? **Source:** where does the expected value come from?

1. **Nothing may skip a check.** In a step class and in a spec: no `if`, no `switch`, no `ready && check()`, no `banner?.close()`,
   no `try/catch`, no `.catch(…)`, no `.then(…)`, no `Promise.allSettled`, `Promise.any` or `Promise.race`,
   no `while`, `do`, `break` or `continue`, and no `return` that leaves a step before its last line.
   Lint stops these, and the type check refuses a line that can never run.
2. **Below the step classes, a missing value is an error.** A page, a component, a model or a control throws with a message.
   It never returns `''`, `[]`, `0`, `undefined` or another default, and it never catches an error to go on. Lint is silent in these layers.
3. **A loop of checks runs at least once, and something proves it:** a type with no empty value, an anchor check before the read,
   or a count next to the loop. The same goes for `filter`, `every`, `some` and a list of cases.
4. **A step named `expect…` asserts on every path**, and every assertion with a promise is awaited.
5. **Every test runs.** No `test.fail`, `test.slow`, `test.setTimeout` or `describe.configure`, and no branch, `filter` or `slice`
   around the tests of a spec. Lint stops these in a spec. It does not read the case lists (`*.cases.ts`):
   the number of tests in `--list` is the number of scenario ids.
6. **The expected value never comes from the element under check.** Not in the same line, and not through a variable.
   One known limit: in LD-02 the address of "Next Profile" says which card is expected, because the site gives no rule
   for the order of the profiles. The expected name and job title still come from the card, and the test first checks
   that the link led to another person (decision 24 in `docs/decisions.md`).
7. **A check is false before the action.** A check that only repeats what the test typed needs a second check of what the page did with it.
8. **A negative check has a positive twin.** `toBeHidden()`, `toHaveCount(0)` and `not.toBeVisible()` are true for a locator that finds nothing.
   A check that waited comes first, and proves the locator and the moment.
9. **A matcher can be wrong.** No `toBeTruthy()` or `toBeDefined()` on an object, no `?.` inside `expect`, no count "at least zero".
   The full value where it is known, not a part of it.
10. **The locator finds one element, and the right one.** It starts from the header, the main part, the footer or the root of a component.
    A second match is never silenced with `.first()`.
11. **A value that is read at one moment** is checked only after a check that waited for the same state.

Each rule has its patterns, with the bad form in the style of this code base, the reason why it is green, the safe form
and who catches it: `.claude/skills/bam-false-greens/references/catalogue.md` (FG-01 … FG-18).
Lint and the type check catch rules 1 and 5 in step classes and specs, and a part of rule 4 (a missing `await`, an `expect`
with no matcher or no message). They are silent below the step classes, and they do not know what an empty list is.
The rest is caught by the author's hunt, by the reviewer and by the mutation checks.

## Safety: this is a live site

- **Never send the contact form.** A message would reach real people.
- The write guard (`src/framework/network/write-guard.ts`) stops every request that is not a read. Never go around it:
  no `page.route` in the site layer or in tests, no `route.continue()`, no change of the guard rules in `src/site/site-info.ts` to make a test pass.
- A step that clicks "Submit" calls `goOffline()` first, and the form in such a test is never fully valid.
- Do not add load: keep the number of workers low (the default is 2) and do not run long `--repeat-each` loops against the site.
- Do not open any other address of the company, and do not log in anywhere.

## Workflow

Every new scenario goes through the same steps. Each one has a guide in `.claude/skills/`.
If your tool does not load skills, open the file and follow it.

| # | Step | Guide | The step ends with |
|---|---|---|---|
| 1 | **Design** the scenario | `.claude/skills/bam-design-scenario/SKILL.md` | An entry in `docs/test-scenarios.md`: every expected value has a source, every check has a way to fail |
| 2 | **Look** at the real page, safely | `.claude/skills/bam-look-at-page/SKILL.md` | Facts in `docs/site-map.md`, each with a date |
| 3 | **Write** the test | `.claude/skills/bam-write-test/SKILL.md` | `npm run check`, the self-tests, and the scenario with `--repeat-each=5 --retries=0` |
| 4 | **Hunt** for false greens in your own test | `.claude/skills/bam-false-greens/SKILL.md` | One row for each `expect…` method: kill line, ways around it, source |
| 5 | **Review** by a reviewer that did not write the test and cannot edit files | `.claude/skills/bam-review/SKILL.md` | A report with no open blocker and no open major finding |
| 6 | **Prove it fails.** A person starts this step. | `.claude/skills/bam-prove-it-fails/SKILL.md` | Rows in `docs/prove-it-fails.md` |

When a test fails and the reason is not clear: `.claude/skills/bam-triage-failure/SKILL.md`.

**The review.** In Claude Code, `/bam-review NW-01` starts the `test-reviewer` agent in a new context: it has only `Read`, `Grep`
and `Glob`, and it does not see the conversation of the author. In another tool: a new chat with `.claude/agents/test-reviewer.md`
as the prompt. Give the reviewer the scenario id or the changed files, and not your opinion of the test.
A blocker or a major finding is fixed, or it is answered with evidence; then the review runs again, in a new context.
Every "How to prove" of the report is a mutation for step 6.

**Evidence.** No claim without the command and its output. What was not run is reported as "not run".

**Stop and ask the person** when an expected value has no source, when the site does something that the task does not allow,
and when a change comes near the "Submit" button, the write guard or its rules.

## A change in the framework

The workflow above is for a scenario. The code that the scenarios stand on has one more rule:
**a change and its self-test are one change.**

| Changed code | Its self-tests |
|---|---|
| `src/framework/controls/`, `data/`, `meta/`, `network/`, `pages/`, `reporting/` | The folder of the same name in `tests/framework/` |
| `src/framework/reporting/summary/` | `tests/framework/summary/` |
| `src/framework/fixtures.ts` | `tests/framework/fixtures/` |
| `src/site/data/`, and a model with logic of its own in `src/site/models/` (`article-listing.ts`, `leader-directory.ts`) | `tests/site-data/` |

`src/framework/index.ts` only gives out names. It has no behaviour of its own and no self-test.

1. **New behaviour gets a new self-test.** A new control, a new rule of the write guard, a new part of the report:
   each has a test that fails without it.
2. **Changed behaviour changes its self-test in the same change.** A self-test that describes the old behaviour is a wrong document.
3. **See the new self-test fail once**, before the change or with the change taken out. A test that was never red proves nothing.
4. **Run all the self-tests after the change:** `npx playwright test --project=self-test`.
   They are offline: they open no page of the site and add no load to it, so they can run as often as needed.
5. **A self-test that goes red after your change is a question.** First find out which one is wrong, the test or the change.
   Never edit a self-test only to make it green.

No tool checks rules 1, 2 and 3: a green run says only that the old self-tests still pass. The reviewer checks rules 1 and 2.

## What an agent must not do

- Do not weaken or delete an assertion to make a test pass. Do not add a `try/catch`, a branch, a default value or `.first()` for that purpose.
- Do not edit `eslint.config.mjs`, `lint-canaries/`, `playwright.config.ts`, the CI workflow or `.claude/settings.json`
  to make a check pass. If one of them really needs a change, stop and ask the user.
- Do not add an ESLint disable comment.
- Do not add a dependency without asking.
- Do not push. Commit only when the user asks. The user pushes.
- Do not read `.env` files, and do not put secrets, tokens or real personal data into code, test data, logs or prompts.
- Do not send project content to any external service.
- Do not say that something works unless you ran it. Show the command and the result.

## Definition of done

- The scenario is in `docs/test-scenarios.md` with its id, steps, expected result and requirement.
- `npm run check` is clean (type check, lint, and the proof that every lint rule fires), and the self-tests pass.
- A change in `src/framework/`, in `src/site/data/` or in a model with logic came with its self-test ("A change in the framework").
- The scenario passed 5 times in a row with `--retries=0`.
- Every `expect…` method of the scenario has a kill line, no open way around it, and a source for its expected value.
- The reviewer has no open blocker or major finding.
- The test was shown to fail when the behaviour is wrong (`docs/prove-it-fails.md`).
- Every site problem that the test met is in `docs/site-findings.md`, and every new fact about a page is in `docs/site-map.md`.
