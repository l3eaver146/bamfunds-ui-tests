# Recipes: how code is written in this suite

The shapes below are cut from the current code. The file named above each block is the truth: open it before you copy.
The reasons are in `docs/architecture.md` and `docs/decisions.md`; the rules are in `AGENTS.md`.

## What do I need? Where does it go?

| I need… | It is a… | Folder | Copy this example |
|---|---|---|---|
| one more input for a behaviour that a test already checks | case | `tests/site/contact-form/contact-form.cases.ts` | the entry `CF-08` |
| an action or a check in the words of a visitor | method of a step class | `src/site/steps/` | `news-steps.ts` |
| a part of a page that repeats or has its own meaning | component | `src/site/components/` | `article-card.ts`, `contact-form.ts` |
| one more address of the site | page | `src/site/pages/` | `news-page.ts` |
| a value that a step returns or takes | model; one with logic of its own has its offline test in `tests/site-data/` | `src/site/models/` | `article-listing.ts` |
| a new kind of element (a checkbox, a date picker) | control, with its offline test in `tests/framework/controls/` | `src/framework/controls/` | `text-input.ts` |
| test data of a new kind | generator + builder + repository + seed, with their offline tests in `tests/site-data/` | `src/site/data/` | the `contact-request-*.ts` files |
| a change in the framework itself (the guard, the report, the data access) | change with its offline test in the folder of the same name in `tests/framework/` | `src/framework/` | `write-guard.ts` and `tests/framework/network/write-guard.spec.ts` |
| an object for tests (a page, steps, data) | fixture | `src/site/fixtures.ts` | the line of `news` |
| a new scenario | spec, and a case list when inputs repeat | `tests/site/` + the area | `news-paging.spec.ts` |

Take the first row that fits. Most new scenarios stop at row 1 or row 2.

## What each object may do

| Object | May | Must not |
|---|---|---|
| Control | act on its element, read its state, write one log line per action, give out `locator` for checks | assert, know the site |
| Component, page | build controls from locators, give them out, read state (`address()`, `summary()`), throw when it cannot read | assert, hold a flow of a scenario, return a default for a missing value |
| Model | hold what was read, answer questions about it, throw on a state that makes no sense | touch the page |
| Step class | call pages and controls, **assert**, return a value for the next step | create objects, keep state between calls, call another `@step` method, branch, catch |
| Spec | ask fixtures for steps and data, call steps, build data with the builder | use `page`, `expect`, `new`, locators, `test.step`, `if`, `try` |
| Fixture | create objects and give them their dependencies | hold logic |

## Shapes

### A case (`tests/site/contact-form/contact-form.cases.ts`)

```ts
{
  card: {
    id: 'CF-08',
    title: 'A phone number of two digits is too short: "Invalid phone number"',
    suite: 'regression',
    severity: 'medium',
    requirement: INVALID_INPUTS,
  },
  baseline: 'all-fields',
  change: (request) => request.with('phone', '12'),
  expected: [{ field: 'phone', message: INVALID_PHONE }],
},
```

- `baseline` is a valid request from the data layer; `change` makes it wrong. A reader sees at once what the case is about.
- **`change` must leave at least one field wrong.** A valid form at the click on "Submit" is the one thing this suite never does.
  CF-10 and CF-11 check "no error here" and still keep "Your Message" empty for that reason.
- `expected` has the type `ExpectedErrors`: a list with at least one entry. An empty list does not compile.
- The texts come from `src/site/data/error-texts.ts`, which names their source and date. A new text needs a source first.
- The title must not have the at sign: `scenario()` throws, because Playwright reads it as a tag.

### An action step and a check step (`src/site/steps/news-steps.ts`)

```ts
@step((listing: ArticleListing) => `Click the first card of the list: "${listing.first().title}"`)
async openFirstArticle(listing: ArticleListing): Promise<void> {
  await this.newsPage.articles.first().link.click();
  await expect.poll(() => this.article.address(), 'The card must lead to the address written in its link').toBe(listing.first().path);
}

@step((card: ArticleSummary) => `Check that the page is the article "${card.title}"`)
async expectArticleOf(card: ArticleSummary): Promise<void> {
  await expect.poll(() => this.article.address(), 'The address must be the address from the card of this article').toBe(card.path);
  await expect(this.article.heading.locator, 'The article must have the title that its card shows').toHaveText(card.title);
  await expect.poll(() => this.article.title(), 'The title of the browser tab must have the title of the article').toContain(card.title);
}
```

- An action waits only for its own result: the page or the state that it leads to. What the scenario verifies is a step
  named `expect…`, so the test shows it as an Assert line (`AGENTS.md`, rule 12).
- The title function of `@step` takes the same parameters as the method, so the report shows the data of the step.
- An element of the page: `await expect(control.locator, 'what must be true').matcher(...)`. It waits by itself.
- A state that is not an element (the address, the tab title, the count of events, the stopped requests):
  `await expect.poll(() => read(), 'what must be true').toBe(...)`.
- A value that was already read: `expect(value, 'what must be true').toBe(...)`, without `await`.
- Every `expect` has a message. Lint checks that it is there; the reviewer checks what it says.
- The expected values (`article.path`, `article.title`) come from the card: another view of the same record.
  They do not come from the article page that the step is checking.

### A step that reads for a later step (`src/site/steps/news-steps.ts`)

```ts
@step('Read the article cards of the list')
async readArticles(): Promise<ArticleListing> {
  await expect(this.newsPage.articles.first().link.locator, 'The list must show at least one article card').toBeVisible();
  return await this.newsPage.listing();
}
```

The first line is an **anchor**: it waits until the list is there, and it fails on an empty list.
Without it, `listing()` reads zero cards with no error, and every later comparison of two empty lists is true (FG-04, FG-05).
`LeadershipSteps.readDirectory()` has the same shape.

### Two sides of a check (`src/site/steps/leadership-steps.ts`)

```ts
for (const name of names) {
  await expect(founders.cardOf(name).link.locator, `The group "Founders" must show a card with the name "${name}"`).toBeVisible();
}
await expect(founders.cards.locator, 'The group "Founders" must have one card for each founder and no other card').toHaveCount(
  names.length,
);
```

The loop says what must be there. The count says that nothing else is there, and it still fails when the loop ran zero times.
`ContactFormSteps.expectErrors()` uses the same pair, and its doc comment says why the order matters.

### Shared code of two steps (`src/site/steps/leader-profile-steps.ts`)

```ts
@step('Click "Next Profile"')
openNextProfile(): Promise<string> {
  return this.follow(this.profile.nextProfile);
}

private async follow(link: Link): Promise<string> { … }
```

A private method has no `@step`. A `@step` method that calls another `@step` method fails at run time with
"Step … was called inside step …".

### A model that refuses an empty list (`src/site/models/article-listing.ts`)

```ts
private readonly articles: readonly [ArticleSummary, ...ArticleSummary[]];

constructor(articles: readonly ArticleSummary[]) {
  const [first, ...others] = articles;
  if (first === undefined) {
    throw new Error('A list of articles must have at least one article, but the page gave none');
  }
  this.articles = [first, ...others];
}
```

The field has a type with no empty value, and the constructor is the only door to it. So every step that gets an
`ArticleListing` can loop over it or filter it, and "nothing in common" can never be true because both lists were empty (FG-05).

Below the step classes, lint allows `if`, `try` and defaults. So this layer has one rule of its own:
**a value that is missing is an error with a message, never `''`, `[]`, `0` or `undefined`** (FG-03).
An `if` that chooses an *action* from the test data is fine: `ContactForm.fill()` skips a field whose value is empty,
because "the visitor left the field empty".

### A component (`src/site/components/article-card.ts`)

```ts
export class ArticleCard {
  readonly link: Link;
  readonly title: TextBlock;

  constructor(root: Locator, name: string, log: ActionLog) {
    this.link = new Link(root, name, log);
    this.title = new TextBlock(root.getByRole('paragraph'), `title of the ${name}`, log);
  }
}
```

- A component gets its root locator, a name and the log through the constructor. Its locators start from the root.
- The second argument of a control is the name that the log and the error messages use. Write it as a visitor would say it.
- A locator that is not a role, a label, a placeholder or a text needs a doc comment that says why
  (see `LeadershipPage.cards` and `ContactForm.errorUnder()`).

### A page (`src/site/pages/news-page.ts`)

A page extends `SitePage`, sets `readonly path`, and builds its controls from `this.main`.
`SitePage` gives `header`, `footer` and `main`; `BasePage` gives `address()`, `title()`, `goBack()` and the protected `openAt()`.
Only `HomePage` is opened by address: every other page is reached through the header or the footer (decision 13).

### A fixture (`src/site/fixtures.ts`)

```ts
news: [async ({ report, newsPage, articlePage }, use) => use(new NewsSteps(report, newsPage, articlePage)), { box: true }],
```

Add the name and the type to `SiteFixtures` too. This file is the only place with `new` for pages, steps and data sources.
A step class that clicks something that could send data takes `NetworkLock` (the fixture `writeGuard`), like `ContactFormSteps`.

### A spec (`tests/site/news/news-paging.spec.ts`)

```ts
const newsPaging = scenario({
  id: 'NW-01',
  title: 'A visitor goes to page 2 of the news list, opens an article, and the Back button returns to page 2',
  suite: 'regression',
  severity: 'high',
  area: Area.news,
  owner: Owner.vladislavPraskov,
  requirement: 'Task, scenario 3: Additional scenario NW-01 (docs/test-scenarios.md)',
});

test(newsPaging.title, newsPaging.details, async ({ navigation, news }) => {
  // Arrange
  await navigation.openHomePage();
  await navigation.openNewsFromHeader();
  const firstPage = await news.readArticles();

  // Act
  await news.goToPage(2);
  const secondPage = await news.readArticles();

  // Assert
  await news.expectAddressOfPage(2);
  await news.expectNoSharedArticles(firstPage, secondPage);
  …
});
```

- The body is Arrange / Act / Assert, under the three marks (`AGENTS.md`, rule 12). A scenario with more than one action
  repeats Act and Assert. A read of what the action gave (`readArticles()` after `goToPage(2)`) belongs to its Act.
  The card of a single test stands above the test; the card of a case is in the case list.
- `test` comes from `@site/fixtures`, never from `@playwright/test`.
- The test starts on the home page and walks like a visitor (decision 13).
- A value that goes from one step to the next is a `const` in the test. Nothing else lives there.
- Test data: `contactRequestBuilder.from(await contactRequests.getByDataSet('all-fields')).with('phone', '12').build()`.

## Rules that are easy to forget

- **One public method of a step class = one step in the report = one screenshot.**
- **A check step is named `expect…`.** Lint counts such a call as the assertion of a test, and it trusts the name:
  the method must really assert (FG-07).
- **A control gives its `locator` only for checks.** Actions go through the methods of the control, so they are logged.
- **Constructor injection only.** No `static`, no singleton, no module-level variable.
- **Network code lives only in the framework.** The site layer and the tests never call `page.route`.
- **A form taller than the window** needs the step option `{ picture: 'full-page' }` (`WHOLE_FORM` in `contact-form-steps.ts`),
  or the picture of the step does not show what the step checked.
- **An element below the first screen**: scroll to it in the step before the check (`expectFounders` does), for the same reason.

## Comments

The rule (`AGENTS.md`): no step-by-step comments inside a method. Write a doc comment only on a class or method
whose purpose or reason the code cannot say itself. The three marks `// Arrange`, `// Act` and `// Assert` are the only comments inside a test.

| | Example | Why |
|---|---|---|
| Good | `ContactFormSteps.expectErrors()`: "The order of the checks matters. The errors that must be there come first. These checks wait, so after them the form has finished its validation…" | The code shows the order. It cannot show that the order is on purpose. |
| Good | `LeaderProfileSteps.expectPhotoOf()`: "A broken image is also "visible", so the step asks the browser if it has the picture." | It says why the simple check is not enough. |
| Bad | `// click the button` above `await number.click();` | It repeats the code. |
| Bad | `/** Opens the first article. */` on `openFirstArticle()` | It repeats the name. The `@step` title already says it. |

## Worked examples from this repository

### CF-08: a new input is only a case

"A phone number of two digits" has no step, page or spec of its own: the behaviour (the page shows an error under a field)
is checked by `expectErrors()` and `expectNotSent()`, which every case of `SITE_VALIDATION_CASES` shares.
The whole scenario is the entry shown above, one row in `docs/test-scenarios.md`, and one more test in the `--list` count.

### NW-01: what a new area needs, layer by layer

| Layer | What the area has | File |
|---|---|---|
| Component | the card of an article; the page numbers | `src/site/components/article-card.ts`, `news-pager.ts` |
| Page | the list; the article | `src/site/pages/news-page.ts`, `article-page.ts` |
| Model | what a card shows; one page of the list | `src/site/models/article-summary.ts`, `article-listing.ts` |
| Steps | eight methods of `NewsSteps`; `openNewsFromHeader()` in `NavigationSteps` | `src/site/steps/news-steps.ts`, `navigation-steps.ts` |
| Fixture | `newsPage`, `articlePage`, `news` | `src/site/fixtures.ts` |
| Spec | the card and eleven step calls | `tests/site/news/news-paging.spec.ts` |

The area has no control of its own: a card is a `Link`, a page number is a `Button`, a title is a `TextBlock`.
No expected title is in the code: the list of news changes, so the test compares a card with its article.
