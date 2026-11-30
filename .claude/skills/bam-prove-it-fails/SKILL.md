---
name: bam-prove-it-fails
description: Prove that a passing test of the bamfunds.com suite can fail - one temporary change in our own files, one run of one test, restore the file, one row in docs/prove-it-fails.md. A person starts this guide, because every mutation is one more visit to a live site and an edit of source files on purpose.
argument-hint: [scenario id, for example NW-01]
disable-model-invocation: true
allowed-tools: Bash(grep *)
---

# Prove it fails

**Input:** $ARGUMENTS

A reading of the code says that a check should fail. Only a run shows that it does.
The site is never broken: every change is in our own files, and it is temporary.

## Stop rules

- **A person starts this guide and approves the list of mutations before the first run.** Each mutation loads the live site once.
- **Never touch the protection.** No mutation in `src/framework/network/`, `src/framework/fixtures.ts`, `playwright.config.ts`
  or `src/site/site-info.ts`, and none of the `goOffline()` call or of the wait before it in `ContactFormSteps.submit()`.
- **A form case stays wrong.** Every mutation of a CF test keeps at least one wrong field in the typed data.
- **"The form was not sent" is never proven against the site.** Its proof is offline:
  `npx playwright test --project=self-test tests/framework/network/write-guard.spec.ts`.
- **One mutation at a time, and the file is restored before anything else happens**, also when the run breaks.
- **Only the output of a real run goes into the table.** Nothing from memory.

## Live facts

The sections of the log now:

!`grep -hE "^### " ${CLAUDE_SKILL_DIR}/../../../docs/prove-it-fails.md`

Claude Code fills in the lines above when this guide loads. In another tool, run the command by hand from the project
root: the variable in it is the folder of this file.

## Procedure

1. **Start from green.** `npm run check` is clean, and the test passes once:
   `npx playwright test --project=chromium --workers=1 --retries=0 -g "NW-01 "`. Show both outputs.
   `--retries=0`: a mutant that fails must not open the site a second time.
2. **Make the list.** One mutation for each key check. Take them from the column "Mutation that must go red" of the
   author's gate (`bam-false-greens`) and from "How to prove" of the review. Choose the kind with the table below.
   Show the list to the person and wait for a yes.
3. **For each mutation:**
   1. **Back up the file** to a new folder outside the project: `mktemp -d` gives one. This copy is the way back.
      Do not use git to bring the file back: the working folder may hold other changes.
      Do not use `test-results/`: Playwright empties it at the start of every run.
   2. **Make the one change.** In Claude Code, the hook `.claude/hooks/check-on-edit.mjs` runs the type check and lint
      on the file after the edit. In another tool, run `npm run typecheck` and `npm run lint` yourself.
      A mutation that breaks them is not a mutation: choose another.
   3. **Run only this test**, with `--workers=1` and the space after the id.
   4. **Read the failure** and name the result with the second table below.
   5. **Restore the file** from the copy. Then `diff` of the copy and the file must print nothing.
   6. **Add the row** to `docs/prove-it-fails.md`, in the section of the scenario:
      `| Test | Mutation | Result | Failure message (short) |`. The mutation names the file and the change.
4. **Decide about each survivor** with the third table below. Never write "failed as expected" for a test that passed.
5. **Finish.** `npm run check` and `npx playwright test --project=self-test` are green. Each test that was mutated passes once more.
   Update the numbers at the top of `docs/prove-it-fails.md` and its section "What these checks do not prove".

## Which mutation

| The check | Strongest mutation | Row in the log that did it |
|---|---|---|
| An exact text | Change the expected value by one letter | CF-02: "This field is requird" |
| A count | Take one entry out of the expected list | LD-01: 2 founders expected, 3 received |
| A check after an action | Remove the action from the spec, then from inside the step | NW-01: `goToPage(2)` removed |
| A locator | Point it at a neighbour element | LD-01: the group "Investment Team Partners"; CF-04: the block of Last Name |
| "Nothing happens" (no error under the other fields) | Make the thing happen: one more wrong field that the case does not expect | CF-03: First Name also left empty |
| Two guards for one promise | Take one guard out, so the other one is alone | CF-03: the per-field loop taken out, the count alone fails |
| Two views of one record | Give the same view twice, or change one side | NW-01: `expectNoSharedArticles(secondPage, secondPage)` |
| "The form was not sent" | None against the site. The offline self-tests of the write guard. | "The form was not sent" |

Removing the action proves nothing for a "nothing happens" check: nothing happens without the action too.

## What the run says

| The run | Write in "Result" | Then |
|---|---|---|
| A check failed, with the message of the step and both values | failed as expected | Next mutation. |
| An action timed out, or the framework threw an error | failed, but … (weaker proof) | Add a second mutation that reaches the check itself (as for the hover in LD-01 and the counter in CF-14). |
| The type check or lint failed | — (no row) | Not a mutation. Choose another. |
| The test passed | **survived** | The third table. |

## A mutation survived

| Why | Do | Example |
|---|---|---|
| The change does not alter what the test sees (an equivalent mutation) | Keep the row, and say why under "Mutations that survived". Try a mutation that does change it. | LD-01, the grandparent block |
| The check is weak | Restore, make the check stronger, pass the gates of `bam-write-test` again, repeat the mutation. | — |
| The site gives no rule that a stronger check could use | Stop and ask. The limit becomes a decision in `docs/decisions.md` and, if it is about the site, a finding. | LD-02, the direction of "Next Profile": decision 24 and F-10 |

## Gate: show this

- The rows you added, with the real messages.
- For every mutated file: the `diff` command after the restore, with its empty output.
- The outputs of `npm run check` and of the self-tests after the last restore.
- The survivors and the weaker proofs, and what was decided for each.
- What was not mutated, and why.

## Where the details are

| Question | Read |
|---|---|
| Every mutation that was run, and the two that survived | `docs/prove-it-fails.md` |
| Which check needs which proof | `.claude/skills/bam-false-greens/references/catalogue.md` ("Caught by: mutation") |
| Why LD-02 does not check the direction | `docs/decisions.md`, decision 24 |
| The rules of the live site | `AGENTS.md`, "Safety: this is a live site" |
