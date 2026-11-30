# Prove it fails

This page shows that the passing UI tests can fail. A test that cannot fail gives false confidence.
For each mutation we made one temporary change in our own files, ran one test, and restored the file. The site was never broken, and the form was never sent.
Date: 2026-11-29; five rows are of 2026-11-30 and say so. Browser: Chromium of Playwright 1.65.1. Each run: `npx playwright test --project=chromium --workers=1 -g "<id> "`.
To repeat it, follow `.claude/skills/bam-prove-it-fails/SKILL.md`.

40 mutations. 38 made the test fail, and 2 survived (see below).
Three of the 38 failures are weaker proofs. Their result says so.

39 of the mutations were run on 2026-11-29, one run each. On 2026-11-30 the tests were laid out as Arrange / Act / Assert
(decision 27 in `decisions.md`): steps of NW-01 and LD-02 were split into an action and a check, some steps got new names,
and `founders.ts` moved to `src/site/data/`. No check was removed. The rows below use the new names.
Four mutations of NW-01 were run again on that date: three whose check moved to a new step, and one (`goToPage(2)` removed)
that the new step `expectAddressOfPage` now stops before the old check. One mutation was added for the new step
of LD-02 (`expectNotProfileOf`). These five rows say so. All five ran with `--retries=0`. The first run of one of them stopped
before the changed line, at an article that did not open in 10 s, so it proved nothing and was repeated once.

"In the own wait of an action" in a result means: the test failed with a check message, at the result that the action itself
waits for (the open menu, the address of the new page), before the `expect…` step of the scenario.

## Results

### LD-01: the Leadership page shows the three founders

| Test | Mutation | Result | Failure message (short) |
|---|---|---|---|
| LD-01 | `src/site/data/founders.ts`: "Scott Schroeder" changed to "Scott Schroder" | failed as expected | The group "Founders" must show a card with the name "Scott Schroder" (element(s) not found) |
| LD-01 | `founders.ts`: "Scott Schroeder" removed from the list, so only 2 founders are expected | failed as expected | The group "Founders" must have one card for each founder and no other card. Expected: 2, Received: 3 |
| LD-01 | `founders.spec.ts`: the step `hoverOverAboutUs()` removed | failed, but in an action, not in a check (weaker proof) | `locator.click: Timeout 10000ms exceeded` at the link "Leadership" in the header |
| LD-01 | `src/site/steps/navigation-steps.ts`: `menu.open()` (the hover) removed from the hover step | failed as expected, in the own wait of the action `hoverOverAboutUs` | The open menu "About Us" must show the link "Leadership" (element(s) not found) |
| LD-01 | `src/site/pages/leadership-page.ts`: the group "Founders" pointed at the group "Investment Team Partners" | failed as expected | The group "Founders" must show a card with the name "Dmitry Balyasny" (element(s) not found) |
| LD-01 | `src/site/components/leader-group.ts`: the group block is the grandparent of the title (`'../..'`), not the parent | **survived** | test passed (see "Mutations that survived") |

### LD-02: a founder card opens the right profile, and the profile links lead to profiles that agree with their cards

| Test | Mutation | Result | Failure message (short) |
|---|---|---|---|
| LD-02 | `src/site/steps/leadership-steps.ts`: `openFounderProfile` clicks the second founder card, not the card of Dmitry Balyasny | failed as expected, in the own wait of the action `openFounderProfile` | The card must lead to the address written in its link. Expected: "/about-us/leadership/dmitry-balyasny", Received: "/about-us/leadership/taylor-o-malley" |
| LD-02 | `src/site/pages/leader-profile-page.ts`: `line()` reads the text from the footer, not from the main part | failed as expected | The profile must show the name "Dmitry Balyasny" (element(s) not found) |
| LD-02 | `src/site/steps/leader-profile-steps.ts`: the job-title locator looks for the job title plus "s" | failed as expected | The profile must show the job title "Managing Partner & Chief Investment Officer" (element(s) not found) |
| LD-02 | `leader-profile-page.ts`: the locators of "Next Profile" and "Previous Profile" swapped | **survived** | test passed (see "Mutations that survived") |
| LD-02 | `leader-profile-steps.ts`: the photo is looked for by the name "Scott Schroeder" | failed as expected | The profile must show a photo that is named after Dmitry Balyasny (element(s) not found) |
| LD-02 | `leader-profile.spec.ts`: the step `openPreviousProfile()` removed | failed as expected | The address must be the address from the card of this leader. Expected: ".../dmitry-balyasny", Received: ".../scott-schroeder" |
| LD-02 | `leader-profile.spec.ts`: `expectNotProfileOf` gets the person of the open page, not the founder (added on 2026-11-30) | failed as expected | The link must lead to the profile of another person, not to the profile of Scott Schroeder. Expected: not "/about-us/leadership/scott-schroeder" |
| LD-02 | `leadership-steps.ts`: `expectOpened` (after "See our leaders") expects the address "/about-us" | failed as expected | The address must be the address of the Leadership page. Expected: "/about-us", Received: "/about-us/leadership" |

### CF-01 … CF-11: errors shown by the page

| Test | Mutation | Result | Failure message (short) |
|---|---|---|---|
| CF-01 | `contact-form.cases.ts`: the expected error under Your Message removed | failed as expected | The field "Your Message" must show no error. Expected: hidden, Received: visible |
| CF-02 | `src/site/data/error-texts.ts`: "This field is required" changed to "This field is requird" | failed as expected | The field "First Name" must show the error "This field is requird". Expected: "This field is requird", Received: "This field is required" |
| CF-03 | `contact-form.cases.ts`: First Name also left empty, but not expected | failed as expected (the field's own check) | The field "First Name" must show no error. Expected: hidden, Received: visible |
| CF-03 | the same data change, and in `src/site/steps/contact-form-steps.ts` the loop of per-field "no error" checks taken out | failed as expected (the form-wide count alone) | The form must show exactly 1 known error text(s) in all. Expected: 1, Received: 2 |
| CF-04 | `src/site/components/contact-form.ts`: the error of E-mail Address is looked for in the block of Last Name | failed as expected | The field "E-mail Address" must show the error "This field is required" (element(s) not found) |
| CF-05 | `contact-form.cases.ts`: the error is expected under Last Name, not under Your Message | failed as expected | The field "Last Name" must show the error "This field is required" (element(s) not found) |
| CF-06 | `contact-form.cases.ts`: the expected error under Last Name removed (Last Name still has only spaces) | failed as expected | The field "Last Name" must show no error. Expected: hidden, Received: visible |
| CF-07 | `error-texts.ts`: "Invalid phone number" changed to "Invalid phone numbr" | failed as expected | The field "Phone Number" must show the error "Invalid phone numbr". Received: "Invalid phone number" |
| CF-08 | `contact-form.cases.ts`: under Phone Number "This field is required" is expected, not "Invalid phone number" | failed as expected | The field "Phone Number" must show the error "This field is required". Received: "Invalid phone number" |
| CF-09 | `contact-form.cases.ts`: the two expected texts swapped between First Name and Phone Number | failed as expected | The field "First Name" must show the error "Invalid phone number". Received: "This field is required" |
| CF-10 | `contact-form.cases.ts`: an error under E-mail Address (`first.last+tag@example.com`) is expected | failed as expected | The field "E-mail Address" must show the error "This field is required" (element(s) not found) |
| CF-11 | `contact-form.cases.ts`: an error under the empty optional field Company/School Name is expected | failed as expected | The field "Company/School Name" must show the error "This field is required" (element(s) not found) |

### CF-12 … CF-14: the browser stops a wrong e-mail format

| Test | Mutation | Result | Failure message (short) |
|---|---|---|---|
| CF-12 | `contact-form-steps.ts`: the expected number of "invalid" events 1 changed to 2 | failed as expected | At the click on "Submit" the browser must refuse the e-mail value exactly once. Expected: 2, Received: 1 |
| CF-13 | `contact-form-steps.ts`: `typeMismatch: true` changed to `false` | failed as expected | The browser must see a wrong format in the e-mail field. Expected `"typeMismatch": false`, Received `true` |
| CF-14 | `contact-form-steps.ts`: in `expectBrowserRejectedEmail`, `email` points at the First Name input | failed, but by a thrown guard error, not by a check message (weaker proof) | `locator.evaluate: Error: Call startCountingInvalidEvents() first: the field has no counter of "invalid" events.` |
| CF-14 | `contact-form-steps.ts`: only the focus check points at the First Name input | failed as expected | The browser must move the focus to the e-mail field. Expected: focused, Received: inactive |
| CF-12 | `contact-form.spec.ts`: the step `submit()` removed from the e-mail loop | failed, but by the same thrown guard error (weaker proof); the focus check was not reached | `Call startCountingInvalidEvents() first: the field has no counter of "invalid" events.` |
| CF-12 | `contact-form-steps.ts`: only the click on "Submit" removed from `submit()` (offline and counting stay) | failed as expected | At the click on "Submit" the browser must refuse the e-mail value exactly once. Expected: 1, Received: 0 |

### CF-15: the error goes away when the field is corrected

| Test | Mutation | Result | Failure message (short) |
|---|---|---|---|
| CF-15 | `contact-form.spec.ts`: the correcting step `typeInto('firstName', …)` removed | failed as expected | The field "First Name" must show no error. Expected: hidden, Received: visible |
| CF-15 | `contact-form.spec.ts`: Last Name is corrected instead of First Name (First Name stays empty) | failed as expected | The field "Last Name" must show the error "This field is required" (element(s) not found) |

### "The form still shows the typed values" (`expectNotSent`)

| Test | Mutation | Result | Failure message (short) |
|---|---|---|---|
| CF-02 | `contact-form-steps.ts`: Company/School Name must keep the value plus " x" | failed as expected | The field "Company/School Name" must keep its value. Expected: "QA automation test x", Received: "QA automation test" |

### NW-01: page 2 of the news list and the Back button

| Test | Mutation | Result | Failure message (short) |
|---|---|---|---|
| NW-01 | `news-paging.spec.ts`: the step `goToPage(2)` removed (run again on 2026-11-30) | failed as expected, in `expectAddressOfPage` | The address must have the number of the page. Expected: "/news-and-insights?page=2", Received: "/news-and-insights" |
| NW-01 | `src/site/steps/news-steps.ts`, `expectAddressOfPage`: the address must be `?page=3` (run again on 2026-11-30) | failed as expected | The address must have the number of the page. Expected: "/news-and-insights?page=3", Received: "/news-and-insights?page=2" |
| NW-01 | `news-paging.spec.ts`: the step `goBack()` removed (run again on 2026-11-30) | failed as expected, in `expectListOnPage` | The address must have the number of the page again. Expected: "/news-and-insights?page=2", Received: "/news-and-insights/from-intern-to-full-time-engineer" |
| NW-01 | `news-paging.spec.ts`: `expectNoSharedArticles(secondPage, secondPage)` (the same list twice) | failed as expected | An article of one page must not be on the other page. Received: 11 shared addresses |
| NW-01 | `news-steps.ts`, `expectArticleOf`: the article heading must be the card title plus "!" (run again on 2026-11-30) | failed as expected | The article must have the title that its card shows. Expected: "From Intern to Full-Time Engineer!", Received: "From Intern to Full-Time Engineer" |

### The form was not sent

| Test | Mutation | Result | Failure message (short) |
|---|---|---|---|
| all CF cases | not mutated on purpose. The proof is the offline self-tests of the write guard: `npx playwright test --project=self-test tests/framework/network/write-guard.spec.ts` | 43 passed (2.9 s) | — |

We did not touch the protection: nothing in `src/framework/network/`, `src/framework/fixtures.ts`, `playwright.config.ts`, `src/site/site-info.ts`, and not the `goOffline()` call or the wait before it. Every CF mutation kept at least one wrong field in the typed data.

## Mutations that survived

1. **LD-01, `leader-group.ts`: the group block is the grandparent of the title (`'../..'`).** The test passed.
   We think this mutation did not change the result: the grandparent block still holds only the three founder cards.
   So it is most likely an equivalent mutation, not a weak check. The mutation "group points at Investment Team Partners" did fail.
2. **LD-02, `leader-profile-page.ts`: the locators of "Next Profile" and "Previous Profile" swapped.** The test passed.
   The test does not know who the next person is. It reads the address from the link and checks that the page agrees with the card of that address.
   With the swap, the step "Next Profile" opened Taylor O'Malley (the real "Previous" of Dmitry Balyasny), and the step "Previous Profile" from there led back to Dmitry Balyasny.
   So the walk is symmetric, and every check is still true. (Without the mutation, "Next Profile" from Dmitry Balyasny leads to Scott Schroeder.)
   The test proves "a profile link leads to a real profile that agrees with its card", not "Next goes forward in the list".

What was done after these two results:

- Survivor 1 needs no change: the mutation does not change what the test sees.
- Survivor 2 is a real limit, and it stays, on purpose. To check the direction, the test would need a rule for the order
  of the profiles, and the site gives none: "Next Profile" does not follow the order of the cards
  (the cards go Dmitry Balyasny, Taylor O'Malley, Scott Schroeder; "Next Profile" from the first card opens the third).
  This is written down as a finding in `docs/site-findings.md`. A check that is written to match what the site does today would prove nothing.
- One check was added after this run: "Next Profile" must lead to the profile of another person, not to the page itself.
  Since 2026-11-30 it is a line of the test, the step `expectNotProfileOf(founder)`. We cannot make the site produce such a link,
  so its mutation gives the step the person of the open page: the step must then fail, and it did (the row "added on 2026-11-30").
  After "Previous Profile" the line `expectProfileOf(founder)` does the same work: a link to the page itself would leave
  the address of the neighbour.

## What these checks do not prove

- **The hover.** Removing the hover from the spec fails only in an action timeout (the click on "Leadership"). The check of the open menu was shown to fail by a mutation in the step itself.
- **CF-12 … CF-14 without a counter.** When the counter of "invalid" events was not started on the element, the test fails by a thrown error of the framework, not by a check. The focus check is proven by its own mutation.
- **The bubble text of the browser** is not compared. The check is only that the text is not empty.
- **The photo is really loaded** (`isLoaded()`): this poll was not mutated here. Only the check "a photo named after the leader is shown" was.
- **The direction of "Next Profile" and "Previous Profile"** is not checked (see "Mutations that survived").
- **"The form was not sent"** is proven by the offline self-tests of the write guard, not by a run against the site.
- **The error locator of Company/School Name and Topic.** No case expects an error under these two fields, so their
  locator (`ContactForm.errorUnder()`) is never proven. An error with an unknown text outside the block of such a field is not seen.
- **A send that starts after the last check.** `expectNotSent()` reads the stopped requests once. After it, a write to the
  site still fails the test when it ends; a write to another address is only a `WARN` line of the log.
- One run per mutation. A mutation that fails once is not a stability check.
