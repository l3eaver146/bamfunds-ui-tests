---
name: bam-false-greens
description: Hunt for false greens in a test of the bamfunds.com suite - a check that never runs or cannot fail, such as an early return, a swallowed error, a loop over an empty list, an expected value read from the page, or a negative check on a locator that finds nothing. Use before you say that a test is done, after you write or change an expect… step method, a case list or a reader in a page or component, and when a test is green and you are not sure that it checks anything.
argument-hint: [scenario id or changed files]
allowed-tools:
  - Bash(grep *)
  - Bash(bash .claude/skills/bam-false-greens/scripts/suspects.sh)
---

# Hunt for false greens

**Input:** $ARGUMENTS

A green test proves something only if it could have been red. This guide is the author's gate: you run it on your own
test before anyone else looks at it. The reviewer (`.claude/agents/test-reviewer.md`) then does the same hunt alone.

## Stop rules

- **This gate reads.** It opens no page and runs no site test. A doubt that only a run can settle becomes a proposed mutation;
  the person starts the mutation checks (`bam-prove-it-fails`).
- **A weaker check is not a fix.** If a finding goes away because you deleted or loosened an assertion, the finding is still there.
- **An expected value without a source** stops the work: ask the person.
- **Lint is not the gate.** It guards step classes and specs against a caught error, a branch, an early exit and a test
  that is marked or filtered away. It is silent in pages, components, models and controls, it does not know what an empty
  list is, and it cannot tell where an expected value comes from.

## Live facts

The patterns of the catalogue now:

!`grep -hE "^### FG-" ${CLAUDE_SKILL_DIR}/references/catalogue.md`

Claude Code fills in the lines above when this guide loads. In another tool, run the command by hand from the project
root: the variable in it is the folder of this file.

Each pattern has a bad form in the style of this code base, the reason why it is green, the safe form here,
and who catches it: `references/catalogue.md`, next to this file.

## Procedure

1. **Name the scope.** Every `expect…` method that the scenario calls, every step that reads a value for a later step,
   every private method they use, and the case list.
2. **Run the search:** `bash .claude/skills/bam-false-greens/scripts/suspects.sh` from the project root.
   It only reads files. Each line it prints is a question, not a finding. "nothing found" is evidence too: keep it.
3. **Answer the three questions for every method of the scope**, in the table of the gate below:
   the kill line, every way around it, the source of the expected value.
4. **Go down.** Follow each call of the method into the page, the component, the model and the control.
   Look for what lint does not see there: `try`, `.catch`, `??`, `||`, a default parameter, `?.`,
   and `isVisible()`, `count()` or `all()` used to decide something (FG-03).
5. **Ask for the empty case.** For each loop, `filter`, `every` and case list: what makes sure that it has at least one entry?
   In this code base the answer is one of three: a type or a model that has no empty value (`ExpectedErrors`, `ExpectedNames`,
   `ArticleListing`), an anchor check before the read (`NewsSteps.readArticles()`), or a count next to the loop (`expectFounders`).
6. **Find the twin of each negative check.** `toBeHidden()`, `toHaveCount(0)` and `not.…` are true for a locator that finds
   nothing. Name the positive check that proves the locator and the moment (the table of matchers is in FG-12).
7. **Take the action away in your head.** Would the check pass before the click? Then it proves nothing (FG-10).
8. **Count.** The number of tests in `--list` is the number of scenario ids (FG-08). The search prints the two id counts
   (the specs and `docs/test-scenarios.md`): compare them with the total of `--list`.
9. **Report** with the gate below.

## What you found, and what to do

| Found | Do |
|---|---|
| A way around the kill line | Assert the condition, or make the type refuse the missing value, or throw below with a message. |
| A list that can be empty | A non-empty type, an anchor before the read, or a count next to the loop. |
| An expected value that comes from the page under test | Find its source. No source: stop and ask. |
| A negative check with no twin | Add the positive check before it, on a state that the same action causes. |
| A reader that returns a default | Make it throw. Then check the step that called it: it may need an anchor. |
| A check that static reading cannot settle | Write the mutation that must go red, and hand it to the person. |
| A pattern that the catalogue does not have | Add it ("How to add a pattern" in the catalogue), then fix it. |

## Gate: show this

One row for each method of the scope. An empty cell is a finding.

| Step method | Kill line | Ways around it | What closes each way | Source of the expected value | Mutation that must go red |
|---|---|---|---|---|---|

Two rows from this repository, as a model of the level of detail:

| Step method | Kill line | Ways around it | What closes each way | Source | Mutation |
|---|---|---|---|---|---|
| `ContactFormSteps.expectErrors` | `toHaveText(message)` for each expected error | An empty `expected`; an error locator that never matches, so `toBeHidden()` is always true | The type `ExpectedErrors` has no empty list; the checks that wait come first; the last line counts the error texts of the whole form | `src/site/data/error-texts.ts`: seen on the site, with a date | Change `FIELD_REQUIRED` by one letter |
| `ContactFormSteps.expectNotSent` | `toEqual([])` on `network.sendAttempts()` | The list is empty because the guard was not listening yet, or because the page had not started its own requests | Not closed in the method itself: `submit()` waits until the guard has seen the page's own reCAPTCHA request, and `sendAttempts()` throws when `goOffline()` was not called | The task: a form with a wrong field is not sent | Never on the site: the proof is the offline self-tests of the write guard (`docs/prove-it-fails.md`, "The form was not sent") |

The second row shows two honest answers: the method is safe only together with another step, and its mutation must not
be run on a live site. Say so. Do not write "none".

Then add: the output of the search, the findings that are still open, and what you did not check.

## Where the details are

| Question | Read |
|---|---|
| Every pattern, with code | `references/catalogue.md` |
| The rules in short | `AGENTS.md`, "A check must be able to fail" |
| What lint really catches, and the canaries | `eslint.config.mjs`, `lint-canaries/README.md` |
| Where an expected value may come from | `docs/test-scenarios.md` |
| How to prove a check by breaking the test | `.claude/skills/bam-prove-it-fails/SKILL.md` |
| Mutations that were already run, and the two that survived | `docs/prove-it-fails.md` |
