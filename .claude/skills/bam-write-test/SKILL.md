---
name: bam-write-test
description: Write or change a UI test of the bamfunds.com suite the way this repository does it - case list, step methods that hold every check, page and component code, fixture, spec - with a false-green check of every step and proof by command output. Use when a designed scenario with an id (LD, CF, NW) is ready to automate, when a step class, a page object or a locator must change, and when a lint message about layers, try/catch or branches stops you.
argument-hint: [scenario id, for example CF-08]
allowed-tools: Bash(grep *)
---

# Write a test

**Input:** $ARGUMENTS

The rules are in `AGENTS.md`. This guide is the order of work, the gates, and what to do when something stops you.

## Stop and ask the person

| You see this | Do |
|---|---|
| The scenario has no entry in `docs/test-scenarios.md` | Stop. Design it first with `bam-design-scenario`. |
| An expected value has no source | Stop and ask. Do not read it from the page and paste it into the test. |
| The test is red because the site does not do what the scenario says | Keep the expectation. Use `bam-triage-failure`. |
| Anything near "Submit": a new click that could send data, a form case that is valid at the click, a change of `ContactFormSteps.submit()`, of `src/framework/network/` or of the guard rules in `src/site/site-info.ts` | Stop and ask before you write it. |
| A lint rule, a canary, `playwright.config.ts` or a dependency "needs" a change | Stop and ask (`AGENTS.md`, "What an agent must not do"). |
| You want `try/catch`, an `if`, `.first()`, a longer time limit or more retries to get a green run | That wish is the finding. See "When something stops you". |

## Live facts

The step classes and their public methods now:

!`grep -rhE -e "^export class" -e "^  (async )?[a-zA-Z]+\(.*\): Promise" ${CLAUDE_SKILL_DIR}/../../../src/site/steps`

Claude Code fills in the lines above when this guide loads. In another tool, run the command by hand from the project
root: the variable in it is the folder of this file.

## Procedure

1. **Read the scenario** in `docs/test-scenarios.md`: every step, every expected result, every source.
2. **Reuse first.** Map each row of the scenario to a step method from the list above. Write the map down.
   Only a row with no method needs new code. A new input for an old behaviour is one more case in a `*.cases.ts` file.
3. **Get the facts of the page** from `docs/site-map.md`. A fact that is missing comes from `bam-look-at-page`.
   Every locator you write is one you saw in a tree.
4. **Build from the bottom up, and only what the scenario needs.**
   The table "What do I need?" and the code shapes are in `references/recipes.md`.
   Order: control (rare) → component or page → model → step method → fixture → case list and spec.
   The body of the test is Arrange / Act / Assert, and a check of the scenario is always a step named `expect…` (`AGENTS.md`, rule 12).
5. **Write every check so that it can fail.** For each new or changed `expect…` method, write three answers:
   the kill line, every path around it, and the source of the expected value.
   The rules in short are in `AGENTS.md`, "A check must be able to fail"; the patterns with code are in
   `.claude/skills/bam-false-greens/references/catalogue.md`.
6. **Run the offline gates:** `npm run check`, then `npx playwright test --project=self-test`.
   If you changed `src/framework/`, `src/site/data/` or a model with logic, the self-test of that change is a part of the same change
   (`AGENTS.md`, "A change in the framework").
7. **Run the scenario alone:** `npx playwright test --project=chromium -g "CF-08 "`.
   The space after the id matters: `-g "CF-1"` also finds CF-10 … CF-15.
8. **Run it five times:** the same command with `--repeat-each=5 --retries=0`. A new test gets no second attempt:
   `--retries=0` switches off the one retry of the config. Not more than five: every run is load on a live site.
9. **Read the report** (`npm run report`): each step has a title that a person understands, and its picture shows what the step checked.
10. **Count the tests:** `npx playwright test --project=chromium --list`. The total is the number of scenario ids. It opens no page.
11. **Pass the author's gate** in `bam-false-greens`.
12. **Stop and report** with the evidence table below. The next steps belong to others: an independent review (`bam-review`),
    and the mutation checks, which the person starts (`bam-prove-it-fails`).

## When something stops you

| What you see | Do not | Do |
|---|---|---|
| Lint: "No try/catch here", "No .catch(…) here" or "No .then(…), Promise.allSettled …" | Move the `try` into a page or a component, where lint is silent | Let the error fail the test, and write `await` for every promise. Clean-up belongs in a fixture. |
| Lint: "A step does the same thing on every run" | Hide the `if` in a private method or in a component | Assert the condition. Two behaviours are two step methods and two case lists. |
| Lint: "A step runs every one of its lines" | Rewrite the `while` or the `break` as something that lint does not know | Loop with `for…of` over a list that is never empty, and check every item. |
| Lint: "Every expect of a step has a message" | Write a message that repeats the matcher ("must be visible") | Say what must be true in the words of the scenario: `'The profile must show the name "…"'`. |
| Lint: "A spec registers every case of its list on every run" | Move the `filter` into the `*.cases.ts` file, where lint does not look | Two behaviours are two case lists and two loops. A case that must not run is deleted, with its row in `docs/test-scenarios.md`. |
| Lint: "No test.fail, test.slow, test.setTimeout or describe.configure in a spec" | Raise the limit in `playwright.config.ts` for one test | A slow or red test has a cause: `bam-triage-failure`. A site problem goes to `docs/site-findings.md`. |
| Type check: "Unreachable code detected" | Delete the lines that cannot run and keep the `return` | Delete the `return` or the `throw` above them: the checks under it must run. |
| "strict mode violation … resolved to 2 elements" | Add `.first()` | Start from the header, `main` or the footer, or add `exact: true`. The second match is a fact for `docs/site-map.md`. |
| A time-out while waiting for an element | Raise the limit, add `waitForTimeout` or `force: true` | Find the state that the step must wait for, and assert it before the action. |
| The test passes sometimes, or the report calls it "flaky" | Raise the retries, or take the green run as it is | `bam-triage-failure`: find the class. A test bug that only a second attempt gets past is class "flake". |
| A spec needs a check | Write `expect` in the spec | Add an `expect…` method to a step class. |
| Two steps share code | Call a `@step` method from another one (the report throws "Step … was called inside step …") | A private method without `@step`, like `LeaderProfileSteps.follow()`. |
| A value from the page can be missing | Return `''`, `[]` or `undefined` and go on | Throw in the page, component or model, with a message that names the element. |
| The page shows another text than the scenario | Change the expected text | `bam-triage-failure`. A person decides. |

## Gate: no claim without the command and its output

| Claim | Command | Show |
|---|---|---|
| Types and lint are clean, and every lint rule still fires | `npm run check` | The last lines and the exit code |
| The framework still works | `npx playwright test --project=self-test` | The line with the number of passed tests |
| The scenario passes | `npx playwright test --project=chromium -g "CF-08 "` | The result line |
| It is stable | The same with `--repeat-each=5 --retries=0` | "5 passed" |
| No test was lost | `npx playwright test --project=chromium --list` | The line "Total: … tests in … files" |
| Each check can fail | — | The three answers for every `expect…` method you touched |

Something you did not run is reported as "not run", with the reason. Also list: the files you changed, and what you are not sure about.

## Where the details are

| Question | Read |
|---|---|
| Where a new class goes, what each object may do, code shapes | `references/recipes.md` (next to this file) |
| The layers, the life of one test, the write guard | `docs/architecture.md` |
| Why the project is built this way | `docs/decisions.md` |
| Roles, names and traps of each page | `docs/site-map.md` |
| Every false-green pattern, with the safe form | `.claude/skills/bam-false-greens/references/catalogue.md` |
| The test fails and you do not know why | `.claude/skills/bam-triage-failure/SKILL.md` |
