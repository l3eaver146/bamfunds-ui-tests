# Site findings

These are things seen on the site while the tests were written.
None of them makes a test fail.
Each one must be repeated by a person by hand before it is reported to the owner of the site.

**How they were seen.** In study runs of the pages while the tests were written: a script opened a page, and every request
that is not a read was stopped before it left the browser. Where a step says "Click "Submit"", the script clicked the button
with a form that could not be sent. No person has clicked it.
"Caught by: a study run" means that no check of the suite covers the finding.

The template is the one of `.claude/skills/bam-triage-failure/SKILL.md`. The severity is a proposal, not a measured fact.
Browser for every finding: Chromium of Playwright 1.65.1, desktop size.

## F-1: The page has no check of the e-mail format of its own

- **Requirement:** task, scenario 2: "invalid inputs (for example a wrong e-mail format) show correct error messages".
- **Steps:**
  1. Open the home page, click "Contact Us" in the footer.
  2. Fill the form, with `user@domain` in E-mail Address and Your Message left empty (so the form cannot be sent).
  3. Click "Submit".
- **Expected:** the page rejects an address that cannot receive mail, or at least checks its format itself.
- **Actual:** only the browser checks the format (`type="email"`). `user@domain` is valid by the HTML rule, so the browser accepts it, and the page showed an error only under Your Message.
- **Evidence:** seen while the e-mail cases were written; no file of that run is kept in the repository.
- **Seen on:** 2026-11-28, Chromium.
- **Caught by:** a study run, while CF-12 … CF-14 were written (no test of the suite checks it, see [test-scenarios.md](test-scenarios.md)).
- **Severity:** medium - a visitor can leave an address where no answer can reach them.

## F-2: No field is marked as required for a program or a screen reader

- **Requirement:** not in the task: found while testing.
- **Steps:**
  1. Open the Contact Us page and look at the inputs of the form.
- **Expected:** a required field has `required` or `aria-required="true"` (common practice).
- **Actual:** no field of the form has `required` or `aria-required`. A required field is marked only with a star in its label.
- **Evidence:** one read-only page load.
- **Seen on:** 2026-11-29, Chromium.
- **Caught by:** a study run.
- **Severity:** low - a screen reader user does not hear which fields are required.

## F-3: An error text is not linked to its field

- **Requirement:** not in the task: found while testing.
- **Steps:**
  1. Open the Contact Us page and look at the attributes of the inputs.
  2. Leave the form empty and click "Submit" (an empty form is not sent). Look at the attributes again.
- **Expected:** the field has `aria-invalid="true"` and `aria-describedby` that points at its error text (common practice).
- **Actual:** no `aria-describedby`, no `aria-invalid`. The tests find the error through the parent block of the field (`ContactForm.errorUnder()`), because nothing else connects them.
- **Evidence:** a study run: the attributes were read before the click and after it.
- **Seen on:** 2026-11-29, Chromium.
- **Caught by:** a study run.
- **Severity:** medium - a screen reader user does not hear which field is wrong.

## F-4: The phone field has a type that does not exist, and no field has `autocomplete`

- **Requirement:** not in the task: found while testing.
- **Steps:**
  1. Open the Contact Us page and look at the input of Phone Number and of the other fields.
- **Expected:** `type="tel"` for a phone, and `autocomplete` values for name, e-mail and phone (common practice).
- **Actual:** the phone field has `type="string"`, which is not a valid input type, so browsers treat it as text. A phone does not show the number keyboard. No field has `autocomplete`.
- **Evidence:** one read-only page load.
- **Seen on:** 2026-11-29, Chromium.
- **Caught by:** a study run.
- **Severity:** low - more typing for a visitor on a phone.

## F-5: The pager under the news list has no roles

- **Requirement:** not in the task: found while testing.
- **Steps:**
  1. Open "News & Insights" from the header and look at the page numbers under the list.
- **Expected:** the numbers are links or buttons, and the current page is marked (for example `aria-current="page"`).
- **Actual:** the numbers are plain text with no role and no label. The tests find a number by its text (`NewsPager.page()`).
- **Evidence:** seen while NW-01 was written.
- **Seen on:** 2026-11-28, Chromium.
- **Caught by:** a study run, while NW-01 was written.
- **Severity:** low - a screen reader user may not know which page is shown (to check by hand: is the current page marked in another way?).

## F-6: Analytics load before the visitor answers the cookie notice, and the notice has no "decline"

- **Requirement:** not in the task: found while testing.
- **Steps:**
  1. Open the home page in a new browser with no cookies.
  2. Look at the network requests before any click on the cookie notice.
- **Expected:** analytics wait for consent, and the visitor can decline.
- **Actual:** analytics scripts load before the visitor answers. The notice has only "I understand", no "decline".
- **Evidence:** seen in the network log of a page load without the cookie. The tests start with the cookie of the notice already set, so their logs do not prove this finding. They only show that the page asks for `https://www.google-analytics.com/analytics.js` (a `NET` line "Dropped a telemetry request").
- **Seen on:** 2026-11-28, Chromium.
- **Caught by:** a study run.
- **Severity:** medium - a question of privacy rules, for the owner of the site to judge.

## F-7: The sticky header covers the e-mail field when the browser scrolls to it

- **Requirement:** not in the task: found while testing.
- **Steps:**
  1. Open the Contact Us page and fill the form with `not-an-email` in E-mail Address.
  2. Click "Submit". The browser scrolls to the e-mail field and shows its bubble.
- **Expected:** the field that the browser points at is visible.
- **Actual:** the sticky header covers the field.
- **Evidence:** seen while CF-12 … CF-14 were written.
- **Seen on:** 2026-11-28, Chromium.
- **Caught by:** a study run, while CF-12 … CF-14 were written.
- **Severity:** low - the visitor has to scroll to see the wrong field.

## F-8: "20+ Global Locations", but 19 office cards

- **Requirement:** not in the task: found while testing.
- **Steps:**
  1. Read the line "20+ Global Locations" on the site.
  2. Open the page with the offices and count the office cards.
- **Expected:** at least 20 offices.
- **Actual:** the page with offices showed 19 office cards.
- **Evidence:** a count of the cards in a study run; a person must repeat it.
- **Seen on:** 2026-11-28, Chromium.
- **Caught by:** a study run.
- **Severity:** low - a text that may be out of date.

## F-9: The task and the site give one founder different job titles (about the task, not the site)

- **Requirement:** task, scenario 1.
- **Steps:**
  1. Compare the screenshot of the task with the Leadership page.
- **Expected:** the same job title.
- **Actual:** the task screenshot gives Taylor O'Malley the title "President"; the site says "Co-Founding Partner & Chairman".
- **Evidence:** the task screenshot and the Leadership page.
- **Seen on:** 2026-11-28, Chromium.
- **Caught by:** a comparison of the task screenshot with the page. The tests take only the three names from the task, so this does not affect them.
- **Severity:** low - a question for the author of the task, not a problem of the site.

## F-10: "Next Profile" and "Previous Profile" do not follow the order of the cards

- **Requirement:** not in the task: found while testing (scenario LD-02).
- **Steps:**
  1. Open "About Us" > "Leadership". The cards go Dmitry Balyasny, Taylor O'Malley, Scott Schroeder, Kevin Byrne, … (37 cards).
  2. Open the profile of Dmitry Balyasny (card 1).
  3. Click "Next Profile", then go back and click "Previous Profile".
- **Expected:** "Next Profile" opens the next card of the list (card 2), as a visitor would think.
- **Actual:** "Next Profile" opens Scott Schroeder (card 3), and "Previous Profile" opens Taylor O'Malley (card 2). A visitor who walks through the profiles sees another order than on the list.
- **Evidence:** the `UI` lines of the LD-02 log (the address read from each link), and a mutation run, see [prove-it-fails.md](prove-it-fails.md).
- **Seen on:** 2026-11-29, Chromium.
- **Caught by:** `LD-02` (its log) and the mutation check. LD-02 does not check the direction on purpose (decision 24 in [decisions.md](decisions.md)).
- **Severity:** low - confusing, but every link leads to a real profile.

## Note, not a finding

A Google script on the Contact Us page sometimes posts a report to `csp.withgoogle.com` (seen on 2026-11-28/29, in 2 of 51 runs of the form tests).
It is a report of a third-party script, not a problem of the site. The write guard drops it (the `telemetry` rule in `src/site/site-info.ts`).
