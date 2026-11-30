---
name: bam-look-at-page
description: Look at a page of the live site bamfunds.com in a safe, read-only way - as roles and names - and write down what was seen in docs/site-map.md with a date. Use before any locator is written or changed, when a site fact is missing or old, and when a test fails and the page may have changed. Never used to click Submit.
argument-hint: [path of the site, for example /contact-us] [what you need to know]
allowed-tools: Bash(grep *)
---

# Look at a page

**Input:** $ARGUMENTS

Every locator and every site fact of this project comes from a look at the real page, not from memory.
The site is the live site of a real company, so there is exactly one way to look.

## Stop rules

1. **Never click "Submit" on the contact form.** Not with the script, not with any other tool, not "only to see the errors".
   The script stops write requests, but it does not go offline, and the rule of the project is that a form is never submitted
   outside `ContactFormSteps.submit()`. The form after the click is seen only in the report of a test run:
   the screenshot of the step and the log.
2. **One tool only:** `node scripts/aria-snapshot.mjs`. No other browser tool, no browser extension, no `curl`,
   no `npx playwright codegen`, no `npx playwright open`. They have no write guard, and a visit with them is counted in the
   statistics of the site.
3. **This host only.** Never open "Investor Login" or any link to another host (`docs/site-map.md`, "Never open, never click").
   The script refuses another host as the first address. Code in the second argument could still click away from the site: do not.
4. **The code in the second argument may hover, scroll, wait, type and read.** It must not click a button, press Enter in the form,
   or log in.
5. **Low load.** Read `docs/site-map.md` first. One question is one run. Do not put the script in a loop.
   Every run is a command that the person can see.

## Live facts

The sections that `docs/site-map.md` has now:

!`grep -hE "^## " ${CLAUDE_SKILL_DIR}/../../../docs/site-map.md`

Claude Code fills in the line above when this guide loads. In another tool, run the command by hand from the project
root: the variable in it is the folder of this file.

## Procedure

1. **Check the site map first.** If the page has a section, read it with its "Seen on" date.
   A recent fact needs no new run, unless a test just failed on that page.
2. **Write the question before the run:** "What are the role and the name of X, on page Y, in state Z?"
3. **Run the script** with a recipe from the table below.
4. **Read the answer** with the table "How to read the tree". Keep only the lines that answer the question.
5. **Look for a twin.** Search the output for the same name in the header, in `main` and in the footer.
   On this site most link names appear twice.
6. **Choose the locator** with the table "From the tree to a locator".
7. **Write the fact down** in `docs/site-map.md`: the words of the tree, the address, "Seen on" and the date.
   A problem of the site is not a fact of the map: it goes through `bam-triage-failure` to `docs/site-findings.md`.

## Recipes

| I need | Command |
|---|---|
| A page as it loads | `node scripts/aria-snapshot.mjs /contact-us` |
| The open menu "About Us" | `node scripts/aria-snapshot.mjs / "await page.getByRole('navigation', { name: 'Header' }).getByRole('link', { name: 'About Us', exact: true }).hover(); await page.getByRole('navigation', { name: 'Header' }).getByRole('link', { name: 'Leadership', exact: true }).waitFor()"` |
| Something that is drawn after the load | Add a wait for it as code: `"await page.getByRole('main').getByRole('heading').first().waitFor()"` |
| The title of the browser tab | Add `"console.error('TAB TITLE: ' + await page.title())"`. The tree does not show the title. |
| A field with a typed value | `"await page.getByRole('textbox', { name: 'Phone Number', exact: true }).fill('abc')"`. Typing sends nothing. No click after it. |

Rows 1, 2 and 4 were run in this form on 2026-11-29. Rows 3 and 5 show the shape of the code; adapt the locator to your question.
The script takes the tree right after the page load. A list that the page draws later can be missing from it:
an empty list in the output is a reason to add a wait, not a fact about the site.

## How to read the tree

| Line of the output | Meaning |
|---|---|
| `- link "Contact Us":` with `- /url: /contact-us` under it | Role `link`, name "Contact Us", and the address it leads to. |
| `- heading "Get in touch" [level=2]` | Role, name and level. |
| `- text: Founders` | Plain text with no role. `getByRole` cannot find it. |
| `- textbox "First Name*":` with `- /placeholder: John` | The star is a part of the name. |
| `- link "Article Illustration Lessons from …":` | The name of a link includes the name of the image inside it. |
| `- button "About Us" [expanded]` | A state. The menu is open. |
| `Stopped a write request: POST …` on the error stream | The page tried to write. The request did not leave the browser. Say it in your report. |

## From the tree to a locator

| The tree shows | Locator | Example in the code |
|---|---|---|
| A role and a name, once in its region | `region.getByRole(role, { name, exact: true })` | `Footer.contactUs` |
| A name that includes other text | Filter by what is inside: `filter({ has: … })` | `NewsPage.articles`, `LeaderGroup.cardOf()` |
| `text:` with no role | `main.getByText(text, { exact: true })` | `LeaderProfilePage.line()`, `NewsPager.page()` |
| A block with no role and no name | The parent of its title: `title.locator('..')` | `LeaderGroup`, `ContactForm.errorUnder()` |
| Nothing that a visitor sees | CSS, with a comment that says why nothing else works | `LeadershipPage.cards` |
| Two matches | Start from `navigation "Header"`, `main` or `contentinfo "Footer"`, or add `exact: true` | `Header`, `Footer`, `SitePage.main` |

Two matches are never solved with `.first()`: the second match is a fact about the page (FG-16 in the false-green catalogue).

## Gate: show this

- The question, and the command you ran.
- The lines of the output that answer it. Not the whole tree.
- The number of runs in this task.
- The diff of `docs/site-map.md`, or the words "no new fact".

## Where the details are

| Question | Read |
|---|---|
| What is already known about a page | `docs/site-map.md` |
| What the script does and what it stops | the comment at the top of `scripts/aria-snapshot.mjs` |
| What is forbidden on the live site | `AGENTS.md`, "Safety: this is a live site" |
| The locator may find the wrong element | `.claude/skills/bam-false-greens/references/catalogue.md`, FG-16 and FG-17 |
| The page is not what the tests expect | `.claude/skills/bam-triage-failure/SKILL.md` |
