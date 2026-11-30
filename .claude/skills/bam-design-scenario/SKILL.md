---
name: bam-design-scenario
description: Design a scenario for the bamfunds.com suite before any code is written - steps, expected results, the source of every expected value, how each check can fail, the card and the entry in docs/test-scenarios.md. Use when someone asks for a new test, one more case of the contact form (CF), or more coverage of the Leadership (LD) or News (NW) pages.
argument-hint: [requirement, idea or page of the site]
allowed-tools: Bash(grep *)
---

# Design a scenario

**Input:** $ARGUMENTS

A scenario is written before the code, and the code is then checked against it.
The result of this guide is text: an entry in `docs/test-scenarios.md` and a scenario card. No test code yet.

## Stop and ask the person

Stop, say what you found, and wait for an answer when:

| You see this | Why you stop |
|---|---|
| An expected value has no source (not the task, not the site with a date, not another view of the same record) | A value copied from the page today makes a test that can never fail. |
| The site does something that the task does not allow | A person decides which side is right. Use `bam-triage-failure`. |
| The scenario needs a sent form, a login, another host, or a valid form at the click on "Submit" | The site is live (`AGENTS.md`, "Safety"). |
| The scenario is not one of the task's own | The person approves the list before any code. |
| It needs a new area or a new id prefix | `Area` in `src/site/site-info.ts` is the person's list. |

## Live facts

The scenario ids that the specs use now:

!`grep -rhoE "id: '[A-Z]{2}-[0-9]{2}'" ${CLAUDE_SKILL_DIR}/../../../tests/site`

Claude Code fills in the line above when this guide loads. In another tool, run the command by hand from the project
root: the variable in it is the folder of this file.

A new id is the highest number of its area plus one, and an id is never used again.
The prefixes: `LD` leadership, `CF` contact form, `NW` news.

## Procedure

1. **Find the sentence of the task.** It is in `docs/test-scenarios.md`, "The task, retold". Copy it. It becomes the `requirement` of the card.
2. **Read what is known about the page:** its section in `docs/site-map.md` (roles, names, quirks, what is unsafe).
   If the fact you need is missing or its date is old, look at the page with `bam-look-at-page`. Do not design from memory.
3. **Write the steps as a table**, one behaviour per scenario:

   | # | Step (what the visitor does) | Expected result | Source | How it fails |
   |---|---|---|---|---|

   - **Source** is one of three: the task; the site with a date; another view of the same record
     (`docs/test-scenarios.md`, "Where an expected value may come from").
   - **How it fails** names the broken behaviour that turns this check red. If you cannot name one, the check proves nothing.
4. **Test every expected result against the table "Weak designs" below.** This is the cheapest place to stop a false green.
5. **Choose the level** with the table "Where the check belongs".
6. **Start like a visitor:** the home page first, then the header or the footer (decision 13 in `docs/decisions.md`).
   No scenario opens an inner page by its address.
7. **Contact form only:** write which field stays wrong at the click on "Submit". CF-10 and CF-11 leave Your Message empty for this reason.
8. **Fill the card:**

   | Field | Rule |
   |---|---|
   | id | the letters of the area and the next free number: after `CF-15` comes `CF-16` |
   | title | what the scenario proves, in plain words, with no `@` sign (`scenario()` throws on it) |
   | suite | `smoke` for the short run (today CF-01, CF-12, LD-01), or `regression` |
   | severity | `critical`, `high`, `medium` or `low`: how bad it is for a visitor when this breaks |
   | area, owner | a value of `Area` and of `Owner` in `src/site/site-info.ts` |
   | requirement | the sentence from step 1 |

9. **Write the entry** in `docs/test-scenarios.md` in the form of LD-02: the line with tags and the code path, "Test case",
   the table of steps and expected results, and "Sources". Add the id to "Requirement → tests".
   `README.md` has only the short table.

## Weak designs

| The expected result says | Why it is weak | Design it like this |
|---|---|---|
| "No error is shown" | True before the click and true for a wrong locator (FG-10, FG-12). | First something that proves the form validated, then "no error", then a count over the whole form. See `ContactFormSteps.expectErrors()`. |
| "The page shows 12 cards", and 12 was read today | No source (FG-09, FG-15). | A count from the task, or "at least one" on purpose (NW-01, step 3), or a comparison of two views. |
| "Next Profile opens the next person" | The site gives no rule for the order (F-10, decision 24). | What a visitor needs: the link leads to a real profile that agrees with its card. |
| "The field keeps the typed value" | It repeats what the test typed (FG-11). | Add what the page did with the value: an error, a state, an address. |
| "The page opens" | Any visible element would pass. | The address of the page and the heading of that page. |
| "The text contains …" | The full text is known (FG-17). | The full text, from `src/site/data/error-texts.ts` or from the task. |
| The same behaviour with another input | It is not a new scenario. | One more case in `tests/site/contact-form/contact-form.cases.ts`. |

The `FG` ids are entries of `.claude/skills/bam-false-greens/references/catalogue.md`.

## Where the check belongs

| The rule is about | Level | Folder | Opens the site |
|---|---|---|---|
| What a visitor sees on the site | site test | `tests/site/<area>/` | yes |
| Test data and models: the builder, the generator, the repository, a list that refuses an empty page | offline self-test | `tests/site-data/` | no |
| The framework: a control, the write guard, the report | offline self-test | `tests/framework/` | no |

Only what needs the real site goes to `tests/site/`. Every site test is load on a live site.

## Gate: show this before any code

- The sentence of the task.
- The table of steps, with "Source" and "How it fails" filled in every row that has an expected result.
- The card.
- For a form scenario: the field that stays wrong at the click.
- The diff of `docs/test-scenarios.md`.

Then the next guide is `bam-write-test`, with the id.

## Where the details are

| Question | Read |
|---|---|
| What the task says, and the scenarios that exist | `docs/test-scenarios.md` |
| What each page looks like for a program, and its traps | `docs/site-map.md` |
| Known problems of the site (F-1 … F-10) | `docs/site-findings.md` |
| Why something is not tested | `docs/test-scenarios.md`, "What is not tested, and why" |
| Every way a check can be green for the wrong reason | `.claude/skills/bam-false-greens/references/catalogue.md` |
