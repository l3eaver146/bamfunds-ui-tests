# How AI was used

## The tool

Claude Code, with agents. It was used to write code and documents in this repository.
The suite itself needs no AI: no API key, no language model, nothing of the kind in CI.
It needs only Node.js, Chromium and the site.

## What the author decided

These were the author's decisions, given to the agents as rules:

- a framework as a separate layer, with controls, a base page and components;
- test data through a data provider shaped like SQL, with a fluent builder on Faker and typed models;
- step classes that hold the expectations;
- a report with a picture for every step and a log that a script can parse, given to pages and steps through the constructor;
- tags and parameterised cases; no statics;
- the Playwright HTML report plus an own summary, instead of Allure;
- the two additional scenarios must go through several parts of the site;
- the form of a live site is never sent.

## What the agents did

The agents wrote most of the code and the documents under these rules. The controls below kept them honest.

## The controls in the repository

| Control | Path | What it does |
|---|---|---|
| Rules | `AGENTS.md` (`CLAUDE.md` only imports it) | The layers, the rules for tests, the safety rules, what an agent must not do. |
| Skills | `.claude/skills/`: `bam-design-scenario/`, `bam-look-at-page/`, `bam-write-test/`, `bam-false-greens/`, `bam-review/`, `bam-prove-it-fails/`, `bam-triage-failure/` | One guide for each step of the work, written for this site and this code: stop rules, a procedure, decision tables, a gate that asks for the command and its output. Plain Markdown, so a person can follow them too. |
| Site map | `docs/site-map.md` | What each page showed (roles, names, counts, traps), with the date and the source of every fact. An agent reads it before it writes a locator, so it does not guess. |
| False-green catalogue | `.claude/skills/bam-false-greens/references/catalogue.md`, `.claude/skills/bam-false-greens/scripts/suspects.sh` | 18 ways in which a test of this code base could be green and check nothing, each with the safe form here and who catches it. The author and the reviewer use the same file. The script only reads files. |
| Reviewer | `.claude/agents/test-reviewer.md` | An independent reviewer with the tools `Read`, `Grep` and `Glob` only: it cannot edit files or run commands. For every check it must name the line that fails, the ways around that line and the source of the expected value. A finding has evidence and a way to prove it. |
| Lint rules against false greens | `eslint.config.mjs` (`FALSE_GREEN_SYNTAX`, `NO_BRANCHES_IN_STEPS`, `NO_EARLY_EXIT_IN_STEPS`, `EXPECT_NEEDS_MESSAGE`, `NO_TEST_SELECTION`, `NO_TEST_MARKS`); `allowUnreachableCode: false` in `tsconfig.json` | In step classes and specs: no caught or dropped error (`try/catch`, `.catch`, `.then`, `Promise.allSettled`). In a step class: no branch, no early exit, no `expect` without a message. In a spec: nothing that removes a test or lets it fail. A canary proves each one. |
| Hook | `.claude/hooks/check-on-edit.mjs` | After every edit of a source file: ESLint on the changed file, and for a TypeScript file also a type check of the project. Errors go back to the agent. |
| Permissions | `.claude/settings.json` | `git push` is denied, and so is reading `.env` files. Edits of `eslint.config.mjs`, `lint-canaries/`, `playwright.config.ts`, `.github/` and `.claude/` ask the person first. |
| Lint canaries | `lint-canaries/`, `scripts/check-lint-rules.mjs` | Fail when somebody quietly weakens a lint rule. |
| Mutation checks | `docs/prove-it-fails.md` | Every test was made to fail on purpose. |

## Real cases where a control changed the result

1. **The write-guard policy.** Two flaky failures in 51 runs led to one change of the policy.
   An independent review then found the hole that this change opened, and it was closed.
   The full story is decision 9 in [decisions.md](decisions.md).
2. **Bugs found by self-tests.** An agent that wrote the self-tests of the framework found three real bugs:
   a lone carriage return and two rare Unicode line breaks were not escaped in a log line
   (`src/framework/reporting/log-line.ts`); a line whose first column was not a time was accepted as a log line
   (the same file); an error message crashed on a `bigint` value (`src/framework/data/row-reader.ts`).
   All three were fixed, and the tests stay (`tests/framework/reporting/log-line.spec.ts`, `tests/framework/data/row-reader.spec.ts`).
3. **Review: checks that were true before the action.** Two of three checks of the e-mail cases were already true
   before the click on "Submit". The count of the browser's `invalid` event was added
   (`TextInput.startCountingInvalidEvents()` and `ContactFormSteps.expectBrowserRejectedEmail()`).
4. **Review: a check that could never fail.** "No error under the other fields" could never fail for two fields.
   A count over the whole form was added (`ContactForm.visibleErrorTexts`, checked in `ContactFormSteps.expectErrors()`).
5. **Review proposed to delete the SQL-shaped data layer** as more than the task needs. It was kept on purpose
   (decision 6 in [decisions.md](decisions.md)). Here the person decided, not the tool.
6. **Rejected proposals:** Allure; retries to hide a flake; `networkidle` waits; comparing the text of the browser's bubble;
   longer time limits after a slow evening of the site. Decision 16 says what was done in their place: one retry
   for a site test, which the report shows as "flaky". The person decided it.
7. **Mutation checks:** 40 mutations, 38 made the test fail, 2 survived (one equivalent mutation and one real limit,
   decision 24). See [prove-it-fails.md](prove-it-fails.md).
8. **A last check of the saved report.** A search of the saved HTML report for local paths found the full path
   of the project folder 162 times: Playwright keeps it in every annotation that a test declares.
   A small fixture now makes these paths relative, and a self-test proves it (decision 25 in [decisions.md](decisions.md)).
9. **Guards against false greens.** The author named two ways in which a green test checks nothing: a method that returns
   before its assertions (`if (actual == null) return;`), and a `try/catch` that hides a failed check.
   Three things were added: lint rules, a catalogue and a procedure for the reviewer.
   The lint rules allow no `try/catch` and no `.catch(…)` in step classes and specs, and no branch in a step class, each with a canary.
   The catalogue has 18 patterns in the style of this code base: for each one the bad form was given to ESLint as a step class,
   a component and a spec, and the answer was written down. The first answer showed holes: ESLint was silent on `while`,
   a bare `return;`, `.then(ok, fail)`, `test.fail` and a `filter` on a case list. Each hole that a rule about syntax can
   describe became a rule with a canary, and the type check now refuses unreachable code. The same hunt found three weak
   places in the code: a list of articles could be empty, the list of expected names could be empty, and one negative check
   looked only for known error texts. All three were closed. Lint is still silent below the step classes.
   An offline probe showed which negative matchers of Playwright 1.65.1 pass on a locator that finds nothing.
   The procedure for the reviewer has the same three questions as the gate for the author.
   See decision 26 in [decisions.md](decisions.md).

## What was not done

- The guides in `.claude/skills/` were checked by reading, and every command that fills a live fact into a guide was run.
  A new session of Claude Code 2.1.323 in a clean copy of the project listed the six guides that the model may start
  and the agent `test-reviewer`. `bam-prove-it-fails` is not in that list on purpose: only a person starts it.
  No new scenario was taken through all six steps with them yet.
- In CI, a run with a failed test was not seen: the two runs of 2026-11-30 were green ([README](../README.md), "CI").
- Firefox and WebKit were not tried.
