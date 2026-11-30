# False-green catalogue

A **false green** is a test that passes while the behaviour in its title is broken, or while its checks never ran.
It is worse than a red test: a red test asks for attention, a false green tells everybody that all is well.

This file is the one home of the patterns. Two readers use it:

- the author of a test, through `.claude/skills/bam-write-test/SKILL.md` and the gate in `.claude/skills/bam-false-greens/SKILL.md`;
- the reviewer, `.claude/agents/test-reviewer.md`, which hunts for the same patterns in code it did not write.

The short rules are in `AGENTS.md`, section "A check must be able to fail". The examples are written in the style of
this code base, with its real classes. "Bad" examples do not exist in the code: they show how the mistake would look here.

## Three questions for every check

1. **Kill line.** The feature is broken. Which line of the step goes red? Name it.
2. **Paths.** Can the method end before that line, or run it zero times? List every way.
3. **Source.** Where does the expected value come from: the task, the site with a date, or another view of the same record?
   (`docs/test-scenarios.md`, "Where an expected value may come from".)

A check with no kill line, with a path around it, or with no source is a finding.

## Who catches what

| Word in "Caught by" | Meaning |
|---|---|
| **lint: `NAME`** | A restriction of `eslint.config.mjs`. ESLint reports it as `no-restricted-syntax`. A canary in `lint-canaries/` proves that it fires. |
| **lint: `plugin/rule`** | A named rule of `eslint.config.mjs`, with a canary. |
| **type check** | `tsc` refuses it: `npm run check` fails before ESLint starts. |
| **review** | Nothing automatic sees it. The author's gate and the reviewer's hunt are the only guards. |
| **mutation** | Only a change made on purpose shows it (`.claude/skills/bam-prove-it-fails/SKILL.md`). |
| **count** | The number of tests is compared with the number of scenario ids (FG-08). |

Every "Caught by" below was checked on 2026-11-29: the bad form was given to ESLint as a step class, a component or a spec
of this project, and the answer was read. Where ESLint was silent, the entry says "review".

## Index

| Id | Pattern | Caught by |
|---|---|---|
| | **A. The check never runs** | |
| FG-01 | An early return or a branch before the checks | lint and type check in step classes and specs; review for the lower layers |
| FG-02 | `try/catch` or `.catch` around an action or a check | lint in step classes and specs; review for the lower layers |
| FG-03 | A page, a component, a model or a control hides the problem | review |
| FG-04 | A loop of checks over a list that can be empty | review, mutation |
| FG-05 | `every`, `some`, `filter` on a list that can be empty | review; a model that refuses an empty list |
| FG-06 | A promise that nobody waits for | lint |
| FG-07 | A step named `expect…` that asserts nothing | review; lint for `expect(x)` with no matcher |
| FG-08 | The test did not run, or is allowed to fail | lint in specs; review and count for the case lists |
| | **B. The check runs but cannot fail** | |
| FG-09 | The expected value is computed from the actual value | review |
| FG-10 | A check that is already true before the action | review, mutation |
| FG-11 | A check that only repeats what the test typed | review |
| FG-12 | A negative check on a locator that finds nothing | review, mutation |
| FG-13 | `?.` or `undefined` inside `expect` | review |
| FG-14 | A matcher that is true for any object | review |
| FG-15 | A count or a comparison that cannot be wrong | review |
| | **C. The check looks at the wrong thing, or not closely** | |
| FG-16 | The locator finds another element | review, mutation |
| FG-17 | A loose matcher where the full value is known | review |
| FG-18 | A value read at one moment | lint for one form; review |

---

## A. The check never runs

### FG-01 An early return or a branch before the checks

```ts
// Bad: src/site/steps/leader-profile-steps.ts
@step((leader: LeaderSummary) => `Check that the page is the profile of ${leader.name}`)
async expectProfileOf(leader: LeaderSummary | undefined): Promise<void> {
  if (leader === undefined) {
    return;
  }
  await expect(this.profile.line(leader.name).locator, `The profile must show the name "${leader.name}"`).toBeVisible();
}
```

- **Why it is green.** The card was not found, so the method ends in the usual way. No `expect` ran.
  The report shows a green step with a screenshot.
- **The same mistake in other clothes:** `switch`; `ready && expect(…)`; `shown ? expect(a) : expect(b)`; `this.banner?.close()`;
  `while (cards.length > 0) { expect(…) }`; a `for` with `break`; a bare `return;` above the checks.
- **Safe form here.**
  - The value cannot be missing. The parameter is `LeaderSummary`, with no `undefined`, and the code that reads the page throws
    when it cannot give the value: `LeaderDirectory.byName()` throws "The Leadership page must have exactly one card with …".
  - A condition that must hold is asserted, not skipped: LD-02 has the step `expectNotProfileOf(founder)` after "Next Profile",
    where a weaker author would write `if (nextAddress === founder.profilePath) return;`.
  - Two behaviours are two step methods and two case lists: `expectErrors()` for `SITE_VALIDATION_CASES`,
    `expectBrowserRejectedEmail()` for `BROWSER_EMAIL_CASES`. There is no `if (formCase.kind === …)` anywhere.
  - A ternary that only chooses a value is fine, because the check still runs on every path:
    `.toBe(request.topic === '' ? form.topicPlaceholder : request.topic)` in `expectNotSent()`.
- **Caught by.** lint: `NO_BRANCHES_IN_STEPS` in step classes (`if`, `switch`, `a && b()`, `a ? b() : c()`, `x?.y()` as a whole line;
  canary `checksSometimes` in `lint-canaries/src/site/steps/bad-steps.ts`). lint: `NO_EARLY_EXIT_IN_STEPS` in step classes
  (`while`, `do`, `break`, `continue`, a bare `return;`, any `return` inside a loop; canary `leavesEarly` in the same file).
  lint in specs: `playwright/no-conditional-in-test` inside a test, and `NO_TEST_SELECTION` in the whole file (FG-08).
  type check: `allowUnreachableCode` is `false` in `tsconfig.json`, so a line after a `return` or a `throw` is an error.
  **review:** every branch in a page, a component, a model or a control (FG-03).

### FG-02 `try/catch` or `.catch` around an action or a check

```ts
// Bad: src/site/steps/leadership-steps.ts
@step('Check that the Leadership page is open')
async expectOpened(): Promise<void> {
  try {
    await expect(this.leadershipPage.heading.locator, 'The Leadership page must show its heading').toBeVisible();
  } catch {
    await this.leadershipPage.heading.scrollIntoView();
  }
}

// Bad: the same in one line
await this.contactUs.form.submit.click().catch(() => undefined);
```

- **Why it is green.** `expect` reports a failure by throwing. A caught error is a failed check that nobody sees.
  A caught error of an action is as bad: the test goes on with a page in an unknown state, and a later check can be true for another reason.
- **The same mistake in other clothes:** `.then(onDone, () => undefined)`; `Promise.allSettled([…])`; `try { … } finally { return; }`.
- **Safe form here.**
  - Steps and specs have no error handling at all. The error fails the test, and the report shows the step, the message and the picture.
  - Clean-up is a job of a fixture, after `use(…)`: the write guard is checked there (`failOnUnexpectedWrites()` in `src/framework/fixtures.ts`).
  - "The element is there or not, both are fine" is not a state a test accepts. Decide it in the scenario.
    The cookie notice is the example: the cookie is set before the test, so the notice is never there (decision 14 in `docs/decisions.md`).
- **Caught by.** lint: `NO_TRY_CATCH`, `NO_PROMISE_CATCH` and `NO_PROMISE_SHORTCUTS` (`.then(…)`, `Promise.allSettled`,
  `Promise.any`, `Promise.race`) in step classes and specs (canary `hidesError` in `lint-canaries/src/site/steps/bad-steps.ts`,
  and `lint-canaries/tests/site/bad-test-body.spec.ts`). **review:** all of it below the step classes (FG-03).

### FG-03 A page, a component, a model or a control hides the problem

```ts
// Bad: src/site/components/leader-card.ts
async summary(): Promise<LeaderSummary> {
  const [name = '', jobTitle = ''] = (await this.text.text()).split('\n');
  return { name, jobTitle, profilePath: await this.link.href().catch(() => '') };
}
```

- **Why it is green.** The checks are in step classes, but the values they compare come from here.
  A default (`''`, `[]`, `false`, `0`, `null`) looks like a real answer of the page. LD-02 would then compare the profile
  with an empty name, and `LeaderProfilePage.line('')` is not a check of anything.
- **Safe form here.** Code that reads the page has two honest answers: the value, or an error that names the element.
  - `LeaderCard.summary()` throws "… must show two lines (the name and the job title), but it shows: …".
  - `Link.href()` throws "… has no "href" attribute". `new ArticleListing([])` throws: a page with no article is not a listing.
  - `LeaderDirectory.byName()` and `byProfilePath()` throw unless exactly one card matches.
  - `TextInput.invalidEventCount()` throws when the counter was not started, so a missing set-up is not read as "0 events".
- **The defaults that exist today, and why each one is safe.**
  - `Dropdown.selectedLabel()` gives `''` when no option is selected. It is safe only because no expected value is `''`:
    `expectNotSent()` compares with `form.topicPlaceholder` or with a topic name. A new step that expects "no choice" must not compare with `''`.
  - `ContactForm.fill()` skips a field whose value is `''` ("the visitor left it empty"). The skipped field is still checked later:
    `expectNotSent()` asserts `toHaveValue('')` for it.
- **Caught by.** review only. ESLint has no rule about `try/catch`, `.catch`, `??`, `||` or default values outside step classes and specs.
  The reviewer follows every call of an `expect…` step into these files. `../scripts/suspects.sh` lists the lines to read.

### FG-04 A loop of checks over a list that can be empty

```ts
// Bad: src/site/steps/news-steps.ts
@step('Check that every card of the list leads to an article')
async expectCardsLeadToArticles(): Promise<void> {
  for (const card of await this.newsPage.articles.all()) {
    await expect(card.link.locator, 'A card must lead to an article').toHaveAttribute('href', /^\/news-and-insights\//);
  }
}
```

- **Why it is green.** `ItemList.all()` counts the cards at one moment. The news list is drawn after the page load,
  so the count can be 0, and the body of the loop never runs. A wrong locator of the list gives the same 0.
- **Safe form here.** A loop of checks always stands next to a check that the list has the right size.
  - Test data is typed as "at least one": `ExpectedErrors = readonly [FieldError, ...FieldError[]]`.
    The comment in `src/site/models/field-error.ts` says why. `expectFounders()` takes `ExpectedNames`, the same shape for names:
    `expectFounders([])` does not compile.
  - A count with a source is asserted in the same step: `expectFounders()` loops over the names and then
    asserts `toHaveCount(names.length)`.
  - Where no count has a source, the step waits for an anchor first: `readArticles()` and `readDirectory()` assert that
    the first card is visible before they read the list.
- **Caught by.** review. mutation: point the locator of the list at nothing; the test must fail.

### FG-05 `every`, `some`, `filter` on a list that can be empty

```ts
// Bad
expect(listing.paths().every((path) => path.startsWith('/news-and-insights/')), 'Every card must lead to an article').toBe(true);
```

- **Why it is green.** `[].every(…)` is `true`. `[].filter(…)` is `[]`, so "nothing in common" is true for an empty page.
- **In this code base.** `NewsSteps.expectNoSharedArticles()` is a `filter` with `toEqual([])`. With two empty lists it would be green.
  The model closes that door: the constructor of `ArticleListing` throws when the page gave no article
  (`src/site/models/article-listing.ts`; the self-test is `tests/site-data/article-listing.spec.ts`).
  So the step is safe alone, and a new scenario can use it without a neighbour that guards it.
- **Safe form here.** Make the model refuse an empty list when it is built, as `ArticleListing` does.
  Where there is no model, assert that the list is not empty in the same step, before the check of its items.
- **Caught by.** review. The model and its self-test guard the one list that this code base filters today.

### FG-06 A promise that nobody waits for

```ts
// Bad
names.forEach(async (name) => {
  await expect(founders.cardOf(name).link.locator, `The group "Founders" must show a card with the name "${name}"`).toBeVisible();
});
expect(this.profile.line(leader.name).locator, `The profile must show the name "${leader.name}"`).toBeVisible();
```

- **Why it is green.** The method returns before the checks finish. A failure comes after the test ended, or it is lost.
- **Safe form here.** `for (const name of names) { await expect(…) }`, as in `expectFounders()`.
  Every `expect` on a locator and every `expect.poll` has `await`.
- **Caught by.** lint: `@typescript-eslint/no-floating-promises` and `playwright/missing-playwright-await`.
  The second rule also sees `void expect(…)`; both forms are in the canary `lint-canaries/tests/framework/bad-playwright.spec.ts`.
  lint: `@typescript-eslint/no-misused-promises` for `forEach(async …)`
  (canary `clickEach` in `lint-canaries/src/framework/bad-typescript.ts`).

### FG-07 A step named `expect…` that asserts nothing

```ts
// Bad: src/site/steps/news-steps.ts
@step('Check that the list shows articles')
async expectArticles(): Promise<void> {
  await this.newsPage.listing();
}
```

- **Why it is green.** `playwright/expect-expect` counts every call of a method named `expect…` as the assertion of a test
  (`assertFunctionPatterns` in `eslint.config.mjs`). It trusts the name. `listing()` only reads the cards: it compares nothing with an expected value.
- **The same mistake in other clothes:** `expect(listing.paths(), '…');` with no matcher after it.
- **Safe form here.** An `expect…` method has at least one `expect` that is reached on every path.
  A method that only reads is named `read…`, and it still waits for an anchor: `readArticles()`, `readDirectory()`.
- **Caught by.** review; `../scripts/suspects.sh` lists every `expect…` method with no `expect` in its body.
  lint: `playwright/valid-expect` for `expect(x)` with no matcher (canary in `lint-canaries/tests/framework/bad-playwright.spec.ts`).

### FG-08 The test did not run, or is allowed to fail

```ts
// Bad: tests/site/contact-form/contact-form.spec.ts
for (const formCase of SITE_VALIDATION_CASES.filter((formCase) => formCase.card.suite === 'smoke')) { … }

// Bad
test.fail(title, details, async ({ navigation }) => { … });
```

- **Why it is green.** A run with fewer tests is still "passed". A filter or an empty list registers zero tests without an error.
  `test.fail` turns a red test green. `test.describe.configure({ retries: 2 })` hides a test that fails sometimes.
- **Safe form here.** The number of tests is a fact with three homes that must agree:
  the ids in the specs, the ids in `docs/test-scenarios.md`, and the total of
  `npx playwright test --project=chromium --list` (it lists and opens no page). On 2026-11-29 all three said 18.
  A case list is a literal array in `*.cases.ts`; nothing filters it.
- **Caught by.** lint: `playwright/no-skipped-test` (also `fixme`) and `playwright/no-focused-test`; `forbidOnly` in CI.
  lint in specs: `NO_TEST_MARKS` for `test.fail`, `test.slow`, `test.setTimeout` and `describe.configure(…)`, and `NO_TEST_SELECTION`
  for a branch, a loop with a condition, `break`, `continue`, `filter`, `slice` or `splice`
  (canaries in `lint-canaries/tests/site/bad-test-body.spec.ts`).
  **review and count:** a `filter` inside a `*.cases.ts` file, and a case list that is empty. Lint does not read the case lists.

---

## B. The check runs but cannot fail

### FG-09 The expected value is computed from the actual value

```ts
// Bad: src/site/steps/leadership-steps.ts
const shown = await founders.cards.locator.count();
await expect(founders.cards.locator, 'The group "Founders" must have a card for each founder').toHaveCount(shown);
```

- **Why it is green.** The page is compared with itself. Any number of founders passes.
- **Safe form here.** An expected value has one of three sources.

  | Source | Example in this code base |
  |---|---|
  | The task | `FOUNDERS` in `src/site/data/founders.ts`: "The names are not read from the site." |
  | The site, with a date | `src/site/data/error-texts.ts`: "seen on the site on 2026-11-28" |
  | Another view of the same record | `expectProfileOf(leader)`: `leader` was read from the card on the Leadership page |

  "Another view" means another page or another element. The card and the profile are two views. The same element read twice is one.
- **Stop and ask** when an expected value has none of the three. Do not copy what the page shows today.
- **Caught by.** review. (`toHaveCount(await …count())` passes ESLint.)

### FG-10 A check that is already true before the action

```ts
// Bad: the two checks that CF-12 … CF-14 had at first
const validity = await email.validity();
expect(validity, 'The browser must see a wrong format in the e-mail field').toMatchObject({ valid: false, typeMismatch: true });
await expect(form.visibleErrorTexts.locator, 'The page must show no error text of its own').toHaveCount(0);
```

- **Why it is green.** `typeMismatch` is true from the moment the value is typed. The form shows no error text before any click.
  Both lines pass with the click on "Submit" deleted. This really happened here (case 3 in `docs/ai-usage.md`).
- **Safe form here.** At least one check of the step can be true only because of the action.
  - `submit()` calls `startCountingInvalidEvents()` before the click. `expectBrowserRejectedEmail()` then asserts that
    `invalidEventCount()` is exactly 1, and that the focus is on the e-mail field (before the click it was on the last filled field).
  - `expectErrors()` checks the errors that must be there first. These checks wait, so after them the form has validated.
    Only then "no error under the other fields" means something.
  - LD-02 has the step `expectNotProfileOf(founder)` after "Next Profile". A link to the page itself would make
    the next check true without a click: its expected values come from the address of the link.
- **The question to ask:** "Does this line pass when I delete the action above it?"
- **Caught by.** review. mutation: remove the action; a check must fail, not an action timeout.

### FG-11 A check that only repeats what the test typed

```ts
// Bad
await this.contactUs.form.input('phone').fill('abc');
await expect(this.contactUs.form.phone.input.locator, 'The field "Phone Number" must have the value').toHaveValue('abc');
```

- **Why it is green.** It proves that Playwright can type. It says nothing about what the page did with the value.
- **In this code base.** `expectNotSent()` has `toHaveValue(request.…)` for every field, on purpose: after a click on "Submit"
  the values show that the form was not cleared or replaced. It is never the only proof. The proof of validation is `expectErrors()`
  or `expectBrowserRejectedEmail()`, and the proof of "nothing was sent" is `network.sendAttempts()`.
- **Safe form here.** After an input, check what the page did: an error text, a count, an address, a state of the browser.
- **Caught by.** review.

### FG-12 A negative check on a locator that finds nothing

```ts
// Bad when it stands alone
await expect(form.field('phone').error.locator, 'The field "Phone Number" must show no error').toBeHidden();
```

- **Why it is green.** "Hidden" is true when there is no error. It is also true when the locator is wrong, when the form has
  not validated yet, and when the form did not load. On this site no field has a paragraph under it before the click
  (`docs/site-map.md`, "Contact Us").
- **Which matchers pass on a locator that finds no element** (Playwright 1.65.1, checked offline on 2026-11-29):

  | Pass with no element: a wrong locator stays green | Fail with no element |
  |---|---|
  | `toBeHidden()`, `not.toBeVisible()`, `toHaveCount(0)`, `not.toBeAttached()`, `not.toHaveCount(n)` | `not.toHaveText`, `not.toContainText`, `not.toHaveAttribute`, `not.toHaveValue`, `not.toBeFocused`, `not.toBeChecked`, `not.toBeEnabled`, `toBeDisabled`, `toBeEmpty` |

  For plain values: `expect(undefined).not.toBe(false)` passes, and `toEqual([])` passes for a list that was never filled.
- **Safe form here.** Every negative check has a positive twin that proves the locator and the moment.
  - `expectErrors()`: the expected errors are found with the same `errorUnder()` locator, so the locator is proven in the same step.
    Then the form-wide count of known error texts does not depend on any field locator. `ExpectedErrors` is never empty,
    so the positive twin is always there.
    A limit: the locator of a field is proven only by a case that expects an error under it. No case does for
    Company/School Name and Topic, so an error with an unknown text outside the block of such a field is not seen.
  - `expectBrowserRejectedEmail()`: "no error paragraph under any field" has no twin with the same locator in this step.
    The twin of the moment is the count of "invalid" events, which waits for the click. The `errorUnder()` locator is proven
    by `expectErrors()` in CF-01 … CF-11: when it breaks, those tests go red. The form-wide count of known error texts stands next to it.
  - `goToPage()`: `not.toHaveAttribute('href', firstCardBefore)` fails when there is no first card at all.
  - `expectNotSent()`: `sendAttempts()` must be `[]`. Its twin is in `submit()`, which waits until the guard has seen
    the page's own reCAPTCHA request. And `sendAttempts()` throws when `goOffline()` was not called.
- **Caught by.** review. mutation: make the forbidden thing happen (a second wrong field in the data), and "no other error" must fail.
  See the two CF-03 rows in `docs/prove-it-fails.md`. Never do it by sending the form.

### FG-13 `?.` or `undefined` inside `expect`

```ts
// Bad
expect(directory?.byName(name)?.jobTitle, 'The card must show a job title').not.toBe('');
```

- **Why it is green.** `undefined` is not `''`, so the check passes when there is no card at all.
- **Safe form here.** No optional value between the page and the check. `noUncheckedIndexedAccess` is on, so `list[0]` is
  `T | undefined`: the answer is a model that throws when it is built from nothing (`ArticleListing`), not `?.` and not `!`
  (`@typescript-eslint/no-non-null-assertion` forbids it).
- **Caught by.** lint: `NO_BRANCHES_IN_STEPS` for `object?.check()` as a whole line. **review** for `?.` inside the argument of `expect`.

### FG-14 A matcher that is true for any object

```ts
// Bad
expect(this.leadershipPage.founders.cardOf(name), `The group must have a card of ${name}`).toBeTruthy();
expect(await this.newsPage.listing(), 'The list must be read').toBeDefined();
```

- **Why it is green.** A control, a locator, a model and a promise are always truthy and defined.
  A locator is an object even when it finds nothing on the page.
- **Safe form here.** Assert on `control.locator` with a matcher that waits (`toBeVisible`, `toHaveText`, `toHaveCount`),
  or on a plain value with an exact matcher (`toBe`, `toEqual`).
- **Caught by.** review.

### FG-15 A count or a comparison that cannot be wrong

```ts
// Bad
expect(await this.newsPage.articles.locator.count(), 'The list must show articles').toBeGreaterThanOrEqual(0);
```

- **Why it is green.** A count is never below 0. `toBeGreaterThan(0)` is the same mistake when the scenario promises "exactly 3".
- **Safe form here.** An exact count that has a source: `toHaveCount(names.length)`, where the names are `FOUNDERS` from the task.
  Where no count has a source, the scenario says "at least one" in words (NW-01, step 3), and nobody copies today's number:
  12 and 11 article cards were seen on 2026-11-29, and neither is a rule (`docs/site-map.md`).
- **Caught by.** review.

---

## C. The check looks at the wrong thing, or not closely

### FG-16 The locator finds another element

```ts
// Bad: src/site/components/header.ts
this.leadership = new Link(page.getByRole('link', { name: 'Leadership' }), 'link "Leadership"', log);
```

- **Why it is green.** "Leadership" is always in the footer, and in the header only while the menu "About Us" is open.
  This locator clicks the footer link, the Leadership page opens, and LD-01 passes with a broken hover menu.
- **More traps of this site** (all in `docs/site-map.md`):
  - every link name of the header is also in the footer;
  - `getByRole` matches a part of the name and ignores the case: "Contact Us" also finds "Contact us" on the Leadership page;
  - the home page has three article cards of the same shape as the news list;
  - the contact page has a paragraph in `main` that is not an error.
- **Safe form here.** Start from a region: `navigation "Header"`, `main`, `contentinfo "Footer"`. Use `exact: true`.
  Never add `.first()` to silence "strict mode violation": two matches are information about the page.
  `.first()` is right only when the position is the scenario ("the first card of the list") or the definition of the element
  (`ArticlePage.heading`: the title is the first heading of an article, and the text below it has headings of its own).
- **Caught by.** review. mutation: point the page code at a neighbour element; the test must fail.
  LD-01 with the group pointed at "Investment Team Partners" failed. One such mutation survived, and the reason is written down
  (`docs/prove-it-fails.md`, "Mutations that survived").

### FG-17 A loose matcher where the full value is known

```ts
// Bad
await expect(form.field('phone').error.locator, 'The field "Phone Number" must show an error').toContainText('phone');
await expect(this.leadershipPage.heading.locator, 'The page must show its heading').toHaveText(/leader/i);
```

- **Why it is green.** "Invalid phone number" and "Your phone is fine" both contain "phone".
- **Safe form here.** `toHaveText(message)` with a string compares the whole text: `expectErrors()` uses the constants of
  `src/site/data/error-texts.ts`. Addresses are compared with `toBe`, not with a pattern.
- **The loose matchers that exist today.** The tab title is checked with `toContain(leader.name)` and `toContain(article.title)`.
  The rest of the title has no source in the task. A new loose matcher needs the same kind of reason, written in the doc comment of the step.
- **The one loose name that exists today.** `LeaderProfilePage.photoOf(name)` looks for the name of the leader inside the name
  of the image ("Dmitry Balyasny headshot"): the word "headshot" has no source in the task.
  Every other name in the pages and components has `exact: true`.
- **Caught by.** review; `../scripts/suspects.sh` lists the loose matchers and the name locators without `exact: true`.

### FG-18 A value read at one moment

```ts
// Bad
const errors = await form.visibleErrorTexts.locator.count();
expect(errors, 'The form must show no error').toBe(0);
```

- **Why it is green.** The count is read once. "Nothing yet" and "nothing" look the same.
  With a negative check a one-moment read is a false green. With a positive check it is a test that fails sometimes.
- **Safe form here.**
  - A matcher that waits: `await expect(locator, '…').toHaveCount(n)`.
  - `expect.poll` for a state that is not an element: `address()`, `title()`, `invalidEventCount()`, `selectedLabel()`.
  - A one-moment read only after a step that waited for the result of the action. `expectNotSent()` reads `address()` and
    `sendAttempts()` once, and it always comes after `expectErrors()` or `expectBrowserRejectedEmail()`.
  - `ItemList.all()` is a one-moment read. Wait for an anchor before `listing()` or `directory()`, as `readArticles()` does.
- **Caught by.** lint: `playwright/prefer-web-first-assertions` for `expect(await locator.isVisible()).toBe(true)`. **review** for the rest.

---

## How to add a pattern

1. It happened here, or it can be written with the real classes of this code base. No pattern from a book.
2. Give it the next id. Write the four parts: the bad form, why it is green, the safe form here, who catches it.
3. Check "Caught by" before you write it: give the bad form to ESLint and read the answer. Do not guess.
4. If a grep can find the bad form, add the pattern to `../scripts/suspects.sh`.
5. If ESLint should catch it, that is a change of `eslint.config.mjs` and a new canary: stop and ask the person (`AGENTS.md`).
