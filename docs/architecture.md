# Architecture

How the code is built, layer by layer, and what happens in one test from start to end.
The reasons for each choice are in [decisions.md](decisions.md). The short rules are in [AGENTS.md](../AGENTS.md).

## The layers

```mermaid
flowchart TD
  spec["Test (spec + *.cases.ts)<br/>tests/site/"] --> steps["Step classes<br/>src/site/steps/"]
  spec --> data["Test data<br/>src/site/data/"]
  steps --> pages["Pages and components<br/>src/site/pages/, src/site/components/"]
  pages --> controls["Controls and BasePage<br/>src/framework/controls/, src/framework/pages/"]
  controls --> pw["@playwright/test"]
  fixtures["Fixtures (composition root)<br/>src/framework/fixtures.ts, src/site/fixtures.ts"] -. creates .-> steps
  fixtures -. creates .-> pages
  fixtures -. creates .-> data
```

A layer uses only the layers below it. `src/framework/` never imports from `src/site/`.
The site layer and the tests import the framework only through `@framework` (`src/framework/index.ts`).

## Each layer

### Test

A test is a list of calls to step objects. It has no locator, no `expect`, no `new` and no `page`.
From `tests/site/leadership/founders.spec.ts`:

```ts
test(founders.title, founders.details, async ({ navigation, leadership }) => {
  // Arrange
  await navigation.openHomePage();

  // Act
  await navigation.hoverOverAboutUs();
  await navigation.openLeadershipFromAboutUsMenu();

  // Assert
  await leadership.expectFounders(FOUNDERS);
});
```

The body has three parts, and the three marks are its only comments (decision 27 in `decisions.md`).
Arrange is the test data and the way to the page. Act is the action under test. Assert is the `expect…` steps.
The name of a step says its part: `open…`, `go…`, `hover…`, `fill`, `submit` and `type…` act, `read…` reads what the page shows,
and `expect…` checks. An action waits only for its own result: the state that it leads to (the open menu, the address
and the heading of the new page). So no check of the scenario hides in it.
A read of what the action gave (`const secondPage = await news.readArticles()`) belongs to its Act.
An `expect…` step changes nothing: it may only scroll to the thing that it checks, so that the picture of the step shows it.
A scenario with more than one action (LD-02, NW-01, CF-15) has one Arrange and then one Act / Assert pair for each thing the visitor does.

`scenario({...})` (`src/framework/meta/scenario.ts`) makes the title, the tags (`@smoke`, `@critical`, `@leadership`)
and the annotations (id, owner, requirement) from one card. The card is not test data: it says what the test is.
Many inputs with one behaviour are a list of cases in `contact-form.cases.ts` and one `for` loop in `contact-form.spec.ts`.

| What | Where | Example |
|---|---|---|
| The card of a single test | In the spec, above the test | `founders.spec.ts`, CF-15 in `contact-form.spec.ts` |
| A list of cases: the card, the input and the expected result of each case | `*.cases.ts` next to the spec | `contact-form.cases.ts` |
| Shared test data and every expected text or name, each with its source | `src/site/data/` | `founders.ts`, `error-texts.ts`, `contact-request-seed.ts` |
| What a page object needs to find its page and its controls: the address, the heading, the names of links and fields | The page object or the component | `leadership-page.ts`; the source is `docs/site-map.md` |

### Step classes

`NavigationSteps`, `LeadershipSteps`, `LeaderProfileSteps`, `ContactFormSteps`, `NewsSteps`.
They hold the actions and **all the checks** of the scenarios, in the words of a user.
Every public method has `@step(...)`, and every `expect` has a message that says what must be true.
From `src/site/steps/leadership-steps.ts`:

```ts
@step((names: ExpectedNames) => `Check that the group "Founders" shows exactly these people: ${names.join(', ')}`)
async expectFounders(names: ExpectedNames): Promise<void> {
  const founders = this.leadershipPage.founders;
  await founders.cards.first().link.scrollIntoView();
  for (const name of names) {
    await expect(founders.cardOf(name).link.locator, `The group "Founders" must show a card with the name "${name}"`).toBeVisible();
  }
  await expect(founders.cards.locator, 'The group "Founders" must have one card for each founder and no other card').toHaveCount(
    names.length,
  );
}
```

`ExpectedNames` is a list with at least one name: `expectFounders([])` does not compile, so the loop of checks cannot run zero times.

A step class gets its page and its `StepRunner` (the field `report`) through the constructor.
`report` is public only because the decorator reads it (see `src/framework/reporting/step.ts`).

### Pages and components

Pages: `SitePage` (header, footer and `main` for every page), `HomePage`, `LeadershipPage`, `LeaderProfilePage`,
`ContactUsPage`, `NewsPage`, `ArticlePage`. Components: `Header`, `Footer`, `LeaderGroup`, `LeaderCard`,
`ContactForm`, `ArticleCard`, `NewsPager`. They say where things are and build controls from locators.
They have no `expect`. They may throw an error when they cannot read what they need,
for example `LeaderCard.summary()` when a card does not have exactly two lines.
From `src/site/pages/contact-us-page.ts`:

```ts
export class ContactUsPage extends SitePage {
  readonly path = '/contact-us';
  readonly heading: TextBlock;
  /** The form has no role and no label, and it is the only form in the main part of the page. So its root is the main part. */
  readonly form: ContactForm;

  constructor(page: Page, log: ActionLog) {
    super(page, log);
    this.heading = new TextBlock(this.main.getByRole('heading', { name: 'Get in touch', exact: true }), 'heading "Get in touch"', log);
    this.form = new ContactForm(this.main, log);
  }
}
```

### Controls and the base page

`Control` is the abstract parent of `Button`, `Link`, `TextBlock`, `TextInput`, `Dropdown`, `Picture` and `HoverMenu`.
`ItemList<Item>` is a list of blocks of one kind, and `FormField<Input>` joins an input with its error text.
A control acts on one element, reads it, and writes every action to the log. It checks nothing.
`BasePage` keeps the Playwright `Page` and gives `address()`, `title()`, `goBack()` and `openAt(path)`.
From `src/framework/controls/control.ts`:

```ts
protected perform<Result>(verb: string, action: () => Promise<Result>): Promise<Result> {
  this.log.action(`${verb} ${this.name}`);
  return action();
}
```

### Fixtures

Fixtures are the composition root: the only place that creates pages, step objects and data sources.
`src/framework/fixtures.ts` makes `testLog`, `report`, `writeGuard`, `testDataSeed` and `reportWithoutLocalPaths`.
`src/site/fixtures.ts` extends it with the pages, the step classes and the data. A page builds its own controls and components.

```ts
contactForm: [
  async ({ report, contactUsPage, writeGuard }, use) => use(new ContactFormSteps(report, contactUsPage, writeGuard)),
  { box: true },
],
```

`box: true` keeps the set-up of a fixture out of the list of steps in the report.

## The life of one test

1. **Set-up.** Playwright makes a new browser context for the test. It creates only the fixtures that the test asks for,
   and what they need. `writeGuard` and `reportWithoutLocalPaths` are `auto`, so they are created in every test.
   - `testLog` makes a `TestLog` and writes `START <title>`.
   - `writeGuard` makes a `WriteGuard` and calls `start()`: `context.route('**/*', …)` now sees every request of every page.
   - `report` makes a `TestReport` with the page, a `STEP` logger, a `UI` logger and the screenshot setting.
   - `reportWithoutLocalPaths` shortens the file paths in the annotations of the test, so the report names no folder
     of the computer (decision 25 in [decisions.md](decisions.md)).
   - The pages, step objects and data objects are made with these objects in their constructors.
2. **Steps.** Each call of a `@step` method runs `TestReport.step(title, body)`. It opens a `test.step` of Playwright,
   writes `START <n>. <title>`, runs the body, writes `PASSED` or `FAILED` with the message,
   and attaches a JPEG screenshot of the page (`01 <title>.jpg`). A step inside a step throws an error.
   Every control action inside the step writes a `UI` line. The guard writes `NET` lines, the data layer `SQL` lines.
3. **Teardown**, in the opposite order. `writeGuard` calls `failOnUnexpectedWrites()`: a stopped write to the site
   fails the test, even when every check passed. Then `testLog` writes `END <status>` and attaches the log as `test-log.txt`.
4. **Report.** In the main process `SummaryReporter` reads the results of all tests when the run ends (see below).

## The data chain

The site has no test database, but the data layer has the shape of one, so a real database can replace the stub later.

```
SqlClient (port)  <-  StubSqlClient  wrapped by  LoggingSqlClient (writes SQL lines)
   ^ answers from ContactRequestSeed (two rows: 'required-only', 'all-fields')
ContactRequestRepository.getByDataSet()  ->  RowReader checks every column  ->  ContactRequest (readonly)
ContactRequestBuilder.from(valid).withEmpty('email').build()  ->  a frozen copy with one change
```

- The random values come from `VisitorGenerator`, which uses Faker with a seed.
- The seed of a test is `seedForTest(DATA_SEED, titlePath)` (`src/framework/data/test-seed.ts`, FNV-1a).
  Two tests get different data; the same test gets the same data again. The report shows the seed as an annotation.
- The builder never changes: each `with…` method returns a new builder.

## The reporting chain

The two halves of the reporting share no objects, only names in `src/framework/reporting/report-contract.ts`.

- **In the worker**, inside a test: `TestReport` and the fixtures put screenshots, `test-log.txt`, tags and annotations into the test result.
  Pages, components and controls see the report only as `ActionLog` (one method: `action`). Step classes see it as `StepRunner`.
- **In the main process**: `SummaryReporter` (`src/framework/reporting/summary/summary-reporter.ts`) is a Playwright reporter.
  At the end of the run `SummaryCollector` reads the tree of tests into a `RunSummary`, `summary-renderer.ts` makes Markdown from it
  (pure functions), and `SummaryWriter` writes `summary.json`, `summary.md`, a page per test, the step pictures and the logs.
  The file names come from `summary-layout.ts`.
- A summary must never break a run: the reporter catches every error and prints one line.
- With `--list` nothing runs, so the reporter writes nothing. To see this it reads `_mode`, a private option of Playwright (named in a comment).
- After `merge-reports` in CI the same reporters run on the merged results (`playwright.merge.config.ts`).

The log line format is `time | LEVEL | SOURCE | message`. `formatLogLine` and `parseLogLine` (`src/framework/reporting/log-line.ts`)
are tested as a round trip: line breaks in a message are escaped, so one entry is always one line.

## The write guard

`WriteGuard` (`src/framework/network/write-guard.ts`) has two locks.

- **Lock 1, always on.** Every request that is not GET, HEAD or OPTIONS is stopped before it leaves the browser, whatever its address is.
- **Lock 2, on demand.** `goOffline()` takes the browser offline. `ContactFormSteps.submit()` calls it before the click on "Submit".

The rules come from `siteWriteGuardRules()` in `src/site/site-info.ts`. They never open a lock. They only say what a stopped request means:

| Rule | Meaning |
|---|---|
| `site` | The site's own addresses. A stopped write here fails the test at teardown. |
| `telemetry` | Analytics and player reports. Dropped whatever the method, never an error. |
| `pageLoad` | The reCAPTCHA `reload` request, normal while the page loads. |

Before `goOffline()` a stopped write to another host is only a log line. After it, every stopped write is a send attempt:
`ContactFormSteps.expectNotSent()` checks that `sendAttempts()` is empty. Before going offline, `submit()` waits until the page
has made its own reCAPTCHA request, so a later request of this kind can come only from the click.
Limit: a GET request or a WebSocket that carries data is not seen by lock 1. Only after `goOffline()` does lock 2 stop it.
The guard is proven by its offline self-tests in `tests/framework/network/write-guard.spec.ts` and `tests/framework/fixtures/write-guard-failure.spec.ts`.

## How ESLint guards the layers

`eslint.config.mjs` has one block per layer (`layer/framework`, `layer/site`, `layer/site-pages-and-components`,
`layer/site-steps`, `layer/site-tests`, `layer/site-specs`, …). The blocks forbid, for example:

- in specs: `expect`, `new`, locators, `test.step`, and the fixtures `page`, `context`, `browser`, `request`, `report`, `testLog`, `sql`, `writeGuard` and every `…Page`;
- in pages and components: `expect`;
- in step classes: a public method without `@step`, `new`, `test.step`, a direct action on a locator (`x.locator.click()`);
- in step classes and in specs: `try/catch`, `.catch(…)`, `.then(…)`, `Promise.allSettled`, `Promise.any` and `Promise.race`,
  because an error that is caught or dropped is a failed check that nobody sees;
- in step classes: every branch (`if`, `switch`, `ready && check()`, a ternary or `x?.y()` as a whole statement), because a branch
  can skip the checks under it. A ternary that only chooses a value stays allowed;
- in step classes: every early exit (`while`, `do`, `break`, `continue`, a bare `return;`, a `return` inside a loop),
  and an `expect` without a message;
- in specs: a branch, a loop with a condition, `break`, `continue`, `filter` and `slice`, because they decide which tests exist,
  and `test.fail`, `test.slow`, `test.setTimeout` and `describe.configure`, because they change what a red test means;
- in the framework: any import of the site layer; in the site layer, the site tests, `tests/site-data/` and the config files: `route(…)`, `setOffline(…)`, `route.continue()`, `route.fulfill()` and API requests from Node.js (the framework, its self-tests and `scripts/` may use them);
- everywhere: `static`, `enum`, `let` at the top of a file, a dynamic `import()`, a default export (the config files and the reporter have their own exception).

A rule can stop working without anyone seeing it. So `lint-canaries/` has the same folders as the project, with code that breaks
each rule on purpose and ends the line with `// expect-lint: <rule id>`. `npm run lint:rules` (`scripts/check-lint-rules.mjs`)
lints the canaries and fails when a marker gets no message, a message has no marker, or a layer has no clean canary.
Known hole: `playwright/no-raw-locators` cannot see a template literal with an expression.
`LeadershipPage` uses one (`a[href^="${this.path}/"]`), with a comment that says why.

The type check helps too: `allowUnreachableCode` is `false` in `tsconfig.json`, so a check under a `return` or a `throw` does not compile.

Lint is only the first guard against a test that is green and checks nothing. It has no such rule for pages, components,
models and controls, where a caught error or a default value can hide a missing element. It does not know that a list
can be empty, and it cannot tell where an expected value comes from.
These forms are forbidden by `AGENTS.md` ("A check must be able to fail"), and they are looked for by hand:
the catalogue `.claude/skills/bam-false-greens/references/catalogue.md` says for each of its 18 patterns who catches it
(lint, the review or a mutation), and decision 26 in [decisions.md](decisions.md) says why.

## How parallel runs stay independent

- Every test gets its own browser context, its own objects (fixtures are per test) and its own data seed.
- No `static`, no module-level `let`, no shared variables. ESLint forbids the first two.
- `fullyParallel: true`, so tests of one file also run in parallel. Two workers by default (`WORKERS`).
- CI cuts the list into 3 shards. Each shard writes a blob report, and one job merges them.

## How to add something

Follow the guides in `.claude/skills/`. They are plain Markdown, so a person can follow them too.
The table "What do I need? Where does it go?" and the code shapes are in `.claude/skills/bam-write-test/references/recipes.md`.

- **A control** (a new kind of element): a class in `src/framework/controls/` that extends `Control`, export it in `src/framework/index.ts`,
  and add a self-test in `tests/framework/controls/`.
- **Any other change in `src/framework/` or `src/site/data/`, and a model with logic of its own**: the self-test of the new or changed
  behaviour is a part of the same change, in the folder of the same name in `tests/framework/`, or in `tests/site-data/`
  (data and models). Then all the self-tests run.
  The rule is in `AGENTS.md`, "A change in the framework".
- **A page or a component**: a class in `src/site/pages/` (extends `SitePage`) or `src/site/components/`, and a fixture in `src/site/fixtures.ts` for a page.
  Its roles and names come from `docs/site-map.md` or from a new look at the page (`bam-look-at-page`). A reader throws when it cannot read.
- **A step**: a method with `@step(...)` in a step class of `src/site/steps/`, with a message in every `expect`, no branch and no `try/catch`.
- **A test**: design it first (`bam-design-scenario`, then `docs/test-scenarios.md`), write it (`bam-write-test`),
  hunt for false greens in it (`bam-false-greens`), let an independent reviewer read it (`bam-review`, which uses
  `.claude/agents/test-reviewer.md`), and prove that it fails (`bam-prove-it-fails`).

## If you know C#

| In this code | C# relative |
|---|---|
| Fixtures (`test.extend`, `src/site/fixtures.ts`) | A DI container with a scope per test; the classes get their objects by constructor injection. |
| `@step('…')` decorator (`src/framework/reporting/step.ts`) | An attribute with an interceptor (for example Castle DynamicProxy). |
| `*.cases.ts` list + `for` loop in the spec | `[TestCaseSource]` in NUnit. |
| `readonly` field, `Readonly<…>`, `Object.freeze` in `build()` | `readonly` field, `IReadOnlyList<T>`, an immutable record. |
| `interface SqlClient`, `interface StepRunner` | An interface; the classes depend on it, not on the implementation. |
| `LoggingSqlClient` wraps another `SqlClient` | The decorator pattern, the same in C#. |
| `run-source.ts`: narrow types that Playwright's big objects fit | Interface segregation: a small interface that a big class implements. |
| `Promise<T>` and `async`/`await` | `Task<T>` and `async`/`await`. |
| `abstract class Control`, `protected`, `private` | The same keywords in C#. |
| `type Suite = 'smoke' \| 'regression'` (a union of strings) | An `enum`, but checked by the compiler with no run-time code. |
| `forEachLimited(items, 16, work)` | `Parallel.ForEachAsync` with `MaxDegreeOfParallelism`. |
| `expect.poll(() => …).toBe(…)` | A retry-until-timeout assertion; NUnit has `Assert.That(…, Is.….After(…))`. |
