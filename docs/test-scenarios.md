# Test scenarios

What is tested, step by step, with the expected result of every step and the source of every expected value.
The short table is in the [README](../README.md). The code of a scenario is found by its id (`LD-01`, `CF-07`, …).

## The task, retold

Write UI automation tests for https://www.bamfunds.com/ with Playwright and TypeScript.

| # | Scenario | What the task says |
|---|---|---|
| 1 | Founders | Hover over "About us", go to "Leadership", check that the names of all 3 founders are displayed: Dmitry Balyasny, Taylor O'Malley, Scott Schroeder. |
| 2 | Contact form validation | Go to the form through the "Contact Us" link in the footer. Required fields trigger validation errors. Invalid inputs (for example a wrong e-mail format) show correct error messages. |
| 3 | Two scenarios of the candidate | Two more UI scenarios, with a clear description of the test case and of the expected results. |

## Where an expected value may come from

A test checks the site against a source, never against itself. There are three kinds of source:

1. **The task.** The names of the founders, the path to the pages, "required fields trigger validation errors".
2. **The site, written down with a date.** The task does not give the words of the error messages, so they were read
   from the site on 2026-11-28 and are kept in one file: `src/site/data/error-texts.ts`.
   If the site changes these words, the tests fail, and a person decides which side is right.
3. **Another view of the same record on the site.** A leader card and a leader profile show the same person,
   so the profile is checked against the card. A news card and an article show the same article.
   Such a check finds a broken link or mixed-up data, and it does not break when the firm hires a new partner.

## Every scenario starts like a visitor

Each test opens the home page and then uses the header or the footer, as the task describes.
No test opens an inner page by its address.

## Where a result is checked

A step that leads somewhere waits for that result itself: the open menu, the address and the heading of the new page,
the new first card after a click on a page number. A step that reads waits until there is something to read,
and it fails when a card does not have what it must have.
Every other expected result of the tables below is a step named `expect…`, a line of the test under `// Assert`
(`AGENTS.md`, rule 12).

---

## Scenario 1. Founders

### LD-01 — The Leadership page shows the three founders of the firm

Tags: `@smoke` `@critical` `@leadership`. Source: the task, scenario 1. Code: `tests/site/leadership/founders.spec.ts`.

| # | Step | Expected result |
|---|---|---|
| 1 | Open the home page. | The page shows its main heading. |
| 2 | Hover over "About Us" in the header. | The submenu opens and shows the link "Leadership". |
| 3 | Click "Leadership" in the submenu. | The address is `/about-us/leadership`. The page shows the heading "Our leadership team". |
| 4 | Look at the group "Founders". | The group shows a card with the name "Dmitry Balyasny", a card with the name "Taylor O'Malley" and a card with the name "Scott Schroeder". The group has exactly 3 cards, so nobody else is shown as a founder. |

The job titles are not checked: the task asks for the names. (The screenshot in the task and the site show
different job titles for one founder, see [site-findings.md](site-findings.md).)

---

## Scenario 2. Contact form validation

Code: `tests/site/contact-form/contact-form.spec.ts`, cases in `contact-form.cases.ts`. Every case has the tag `@contact-form`.

**The form is never sent.** The site is the live site of a real company, and a sent form would reach real people.
Three things protect it. Items 2 and 3 are each enough alone. Item 1 protects the form only while the page's own validation works.

1. In every case the form has at least one wrong field at the moment of the click on "Submit".
2. The step "Submit" takes the browser offline before the click.
3. The write guard stops every request that is not a read, in every test.

### The fields

| Field | Required (has a star) | Valid test value |
|---|---|---|
| First Name | yes | a generated first name |
| Last Name | yes | a generated last name |
| E-mail Address | yes | a generated address on `example.com` |
| Company/School Name | no | `QA automation test` |
| Phone Number | no | a number from `+1 312 555 0100` to `+1 312 555 0199` (a range that is kept for fiction) |
| Topic | no | one of the five options of the list |
| Your Message | yes | `Automated UI test. This message must never be sent. Please ignore it.` |

The valid values come from the data layer as two ready sets: `all-fields` (every field has a value) and
`required-only` (only the four fields with a star). A case takes a set and makes one change in it.

### Cases where the page shows its own error (CF-01 … CF-11)

The same steps for every case:

| # | Step | Expected result |
|---|---|---|
| 1 | Open the home page. | The page shows its main heading. |
| 2 | Click "Contact Us" in the footer. | The address is `/contact-us`. The page shows the heading "Get in touch" and the button "Submit". |
| 3 | Fill the form with the data of the case. | — |
| 4 | Go offline and click "Submit". | — |
| 5 | Look at the errors. | Each wrong field shows the expected error text under it. **Every other field shows no error.** In the whole form the number of visible known error texts is the number of expected errors. |
| 6 | Check that the form was not sent. | The address is still `/contact-us`. Every field still shows what was typed. The page did not try to send anything after the click. |

| Id | Suite, severity | Data: the valid set and the change | Expected errors |
|---|---|---|---|
| CF-01 | smoke, critical | every field is empty | "This field is required" under First Name, Last Name, E-mail Address, Your Message |
| CF-02 | regression, high | `all-fields`, First Name is empty | "This field is required" under First Name |
| CF-03 | regression, high | `all-fields`, Last Name is empty | "This field is required" under Last Name |
| CF-04 | regression, high | `all-fields`, E-mail Address is empty | "This field is required" under E-mail Address |
| CF-05 | regression, high | `all-fields`, Your Message is empty | "This field is required" under Your Message |
| CF-06 | regression, medium | `all-fields`, three spaces in First Name, Last Name and Your Message | "This field is required" under these three fields |
| CF-07 | regression, high | `all-fields`, Phone Number is `abc` | "Invalid phone number" under Phone Number |
| CF-08 | regression, medium | `all-fields`, Phone Number is `12` | "Invalid phone number" under Phone Number |
| CF-09 | regression, medium | `all-fields`, First Name is empty and Phone Number is `abc` | "This field is required" under First Name, "Invalid phone number" under Phone Number |
| CF-10 | regression, medium | unusual but valid values: `Anne-Marie`, `O'Malley-Smith`, `first.last+tag@example.com`, `+1 312 555 0100`, topic "General"; Your Message is empty | only "This field is required" under Your Message: the unusual values get no error |
| CF-11 | regression, medium | `required-only`, Your Message is empty | only "This field is required" under Your Message: the fields without a star may stay empty |

Sources: "required fields trigger validation errors" and "invalid inputs show correct error messages" are from the task.
The words "This field is required" and "Invalid phone number" were read from the site on 2026-11-28.

Why CF-10 and CF-11 leave Your Message empty: a case about values that must be **accepted** would need a valid form,
and a valid form must never be submitted. One empty required field makes the form show that it has validated,
so "no error under the other fields" has a meaning, and the form still cannot be sent.

### Cases where the browser stops the form (CF-12 … CF-14)

The field is `<input type="email">`. For these three values the browser itself refuses to submit the form:
it fires an `invalid` event on the field, moves the focus to the field and shows its own bubble.
So the browser stops the form before the page can check anything, and the page shows no error text of its own.
The bubble is not a part of the page, and its words are different in every browser and language.
So the test checks the state that causes the bubble. The words are not compared, but they are written to the test log.

Whether the page has its own check for an address that the browser accepts is not tested here.
For example `user@domain` is valid by the HTML rule. This is a note for [site-findings.md](site-findings.md), not a test.

Steps 1 to 4 and step 6 are the same as above. Step 5 is:

| # | Step | Expected result |
|---|---|---|
| 5 | Look at the e-mail field. | At the click on "Submit" the browser refused the e-mail value exactly once (one `invalid` event on the field; the counting starts in step 4, before the click). The focus is on the e-mail field. The browser reports the value as not valid because of its format (`validity.typeMismatch`). The browser has a message for the visitor (the text is not compared; it is in the test log). No field has an error paragraph of the page under it, and the page shows no known error text anywhere in the form. |

| Id | Suite, severity | Data: `all-fields` with this e-mail | What is wrong |
|---|---|---|---|
| CF-12 | smoke, critical | `not-an-email` | no at sign |
| CF-13 | regression, high | `@example.com` | nothing before the at sign |
| CF-14 | regression, high | `user@` | nothing after the at sign |

Source: "invalid inputs (for example a wrong e-mail format) show correct error messages" is from the task.
What the site really does was seen on 2026-11-28 in Chromium. It is also a finding, see [site-findings.md](site-findings.md).

### CF-15 — The error of a field goes away when the visitor corrects the field, and the other error stays

Tags: `@regression` `@medium`. Source: the task ("required fields trigger validation errors") and the behaviour seen on 2026-11-28.

| # | Step | Expected result |
|---|---|---|
| 1–2 | Open the home page and click "Contact Us" in the footer. | As above. |
| 3 | Fill the form with `all-fields`, but leave First Name and Last Name empty. | — |
| 4 | Go offline and click "Submit". | — |
| 5 | Look at the errors. | "This field is required" under First Name and under Last Name. No error under the other fields. The whole form shows exactly 2 known error texts. |
| 6 | Type a first name into First Name. | — |
| 7 | Look at the errors again. | The error under First Name is gone. "This field is required" is still under Last Name. No error under the other fields. The whole form shows exactly 1 known error text. |
| 8 | Check that the form was not sent. | As above. |

Last Name stays empty to the end, so the form is never valid.

---

## Scenario 3. Two additional scenarios

Both scenarios go through several pages and pass data from one page to the next.
They check that the pages of the site agree with each other, which a check of one page cannot show.

### LD-02 — A founder card opens the profile of this founder, and the profile links lead to profiles that agree with their cards

Tags: `@regression` `@high` `@leadership`. Code: `tests/site/leadership/leader-profile.spec.ts`.

**Test case.** A visitor opens the Leadership page from the menu, opens the profile of the first founder,
walks to the next profile and back with the profile links, and returns to the list of leaders.

| # | Step | Expected result |
|---|---|---|
| 1–3 | Open the home page, hover over "About Us", click "Leadership". | As in LD-01. |
| 4 | Read all leader cards of the page: name, job title and the address of the profile. | The page shows leader cards. Every card has exactly two lines of text: a name and a job title. |
| 5 | Click the card of Dmitry Balyasny in the group "Founders". | The address is the address written in the link of the card. |
| 6 | Look at the profile. | The profile shows the same name and the same job title as the card. The title of the browser tab has the name. |
| 7 | Look at the photo. | The profile shows a photo that is named after the leader, and the browser has really loaded the picture (a broken image fails the check). |
| 8 | Click "Next Profile". | The address is the address written in the link. |
| 9 | Look at the profile. | The page is not the profile of Dmitry Balyasny any more: the link led to another person, not to the page itself. It is the profile of the person whose card has this address: it shows the name and the job title of that card. |
| 10 | Click "Previous Profile". | The address is the address written in the link. |
| 11 | Look at the profile. | The page is the profile of Dmitry Balyasny again: same name, job title and address as in step 6. |
| 12 | Click "See our leaders". | The address is `/about-us/leadership`, and the page shows the heading "Our leadership team". |

Sources: the name of the founder is from the task. Every other expected value is "another view of the same record":
the profile must agree with the card that leads to it. The test does not know who the next person is; it reads the
address from the link and finds the card with that address. So the test keeps working when the list of leaders changes. It fails when a link leads to the page itself,
to a missing profile, or to a profile that does not agree with its card. It does not know which person "Next Profile"
must open (see "What is not tested").

### NW-01 — A visitor goes to page 2 of the news list, opens an article, and the Back button returns to page 2

Tags: `@regression` `@high` `@news`. Code: `tests/site/news/news-paging.spec.ts`.

**Test case.** A visitor opens "News & Insights" from the header, goes to the second page of the list,
opens the first article of that page, and goes back with the Back button of the browser.

| # | Step | Expected result |
|---|---|---|
| 1 | Open the home page. | The page shows its main heading. |
| 2 | Click "News & Insights" in the header. | The address is `/news-and-insights`. The page shows its heading. |
| 3 | Read the article cards of the list: title and address. | The list shows at least one article card. |
| 4 | Click the page number 2 under the list. | The list shows other articles (the first card is a new one). |
| 5 | Read the article cards of the list again. | The list shows at least one article card. |
| 6 | Check the address and compare the two lists. | The address is `/news-and-insights?page=2`. No article of page 1 is on page 2. |
| 7 | Click the first card of the list. | The address is the address written in the link of the card. The heading of the article is the title from the card. The title of the browser tab has the title of the article. |
| 8 | Click Back in the browser. | The address is `/news-and-insights?page=2` again. The first card of the list is the same article as in step 5: the list is on page 2, not on page 1. |

Sources: "another view of the same record" for the article (card and article page), and common rules of paging:
two pages of one list do not repeat an article, the address says which page is shown, and Back returns to the place
the visitor came from. The titles of the articles are not written in the test, because the firm publishes new ones.

### Why these two

| | LD-02 | NW-01 |
|---|---|---|
| What can break for a real visitor | A card leads to the profile of another person, a profile has no photo, "Next Profile" leads nowhere. | Page 2 repeats page 1, the address does not keep the page, Back throws the visitor to page 1. |
| Parts of the site it goes through | header menu, card list, profile page, profile links | header link, card list, pager, article page, browser history |
| What it adds to scenarios 1 and 2 | Scenario 1 checks that the cards are shown. LD-02 checks that they lead to the right place. | A part of the site that scenarios 1 and 2 do not touch, with a list that changes without a page load. |

---

## Requirement → tests

| Requirement of the task | Tests |
|---|---|
| Scenario 1: hover over "About us" → "Leadership" → names of the 3 founders | LD-01 |
| Scenario 2: the form is reached through the "Contact Us" link of the footer | CF-01 … CF-15 (step 2 of every case) |
| Scenario 2: required fields trigger validation errors | CF-01, CF-02, CF-03, CF-04, CF-05, CF-06, CF-11, CF-15 |
| Scenario 2: invalid inputs show correct error messages | CF-07, CF-08, CF-09, CF-10 (phone); CF-12, CF-13, CF-14 (e-mail format) |
| Scenario 3: two additional scenarios with a clear description and expected results | LD-02, NW-01 |

## What is not tested, and why

| Not tested | Why |
|---|---|
| A successful send of the form | It would send a real message to a real company. This is a decision, not a gap. |
| The words of the browser bubble for a wrong e-mail | They belong to the browser, not to the site, and they change with the browser and its language. |
| Firefox and WebKit | The suite runs in Chromium (see the README). The framework has nothing that is special for Chromium, but the e-mail cases look at browser behaviour and would need a run in each browser first. |
| Mobile size | The task describes a hover over the menu, which exists only on a desktop size. |
| The job titles of the founders | The task asks for the names. |
| The direction of "Next Profile" and "Previous Profile" | The site gives no rule for the order of the profiles, and the order is not the order of the cards (see `docs/site-findings.md`). A check would only copy what the site does today. LD-02 checks that each link leads to another, real profile that agrees with its card, and that "Previous" after "Next" returns to the start. |
