// @ts-check

/**
 * ESLint configuration (flat config).
 *
 * The architecture rules of this project are written here as checks. A broken rule fails
 * `npm run lint`, so nobody has to find it in a code review. docs/architecture.md explains the rules in words.
 *
 * The parts of this file:
 *   1. Files: the layers of the project as file patterns.
 *   2. Forbidden syntax: one selector for one mistake, with the message that a developer sees.
 *   3. Forbidden imports: which layer may import what.
 *   4. Rules that are switched on by name, on top of the presets.
 *   5. The configuration: presets first, then one block per layer.
 *
 * Two facts shape this file:
 *   - When two blocks set the same rule for one file, the options of the later block REPLACE the options
 *     of the earlier one. Lists are not merged. So every block that sets `no-restricted-syntax` or
 *     `no-restricted-imports` gives the full list for its files, built from the constants of parts 2 and 3.
 *   - Every rule of this file has a proof. The files in lint-canaries/ break the rules on purpose,
 *     and `npm run lint:rules` (scripts/check-lint-rules.mjs) fails when a rule stops firing.
 */

import { defineConfig, globalIgnores } from 'eslint/config';
import { builtinRules } from 'eslint/use-at-your-own-risk';
import playwright from 'eslint-plugin-playwright';
import tseslint from 'typescript-eslint';

// ---------------------------------------------------------------------------------------------------------------------
// 1. Files
// ---------------------------------------------------------------------------------------------------------------------

/**
 * The folder with the files that break the rules on purpose. It has the same layout as the project.
 * It is exported for scripts/check-lint-rules.mjs. ESLint itself reads only the default export.
 */
export const CANARY_ROOT = 'lint-canaries';

/**
 * Returns every pattern twice: for the real folder and for the same folder inside lint-canaries/.
 * So one rule block checks the real code and the canaries that prove the block.
 * @param {...string} patterns
 * @returns {string[]}
 */
function withCanaries(...patterns) {
  return patterns.flatMap((pattern) => [pattern, `${CANARY_ROOT}/${pattern}`]);
}

const FILES = {
  // These two patterns have no folder in them, so they already cover the canaries.
  typescript: ['**/*.ts'],
  // Plain JavaScript. In this project it always runs in Node.js: this file, scripts/ and the agent hook in .claude/hooks/.
  scripts: ['**/*.mjs'],

  // The reusable framework and its own tests.
  framework: withCanaries('src/framework/**/*.ts'),
  frameworkTests: withCanaries('tests/framework/**/*.ts'),

  // The site layer and its parts.
  site: withCanaries('src/site/**/*.ts'),
  steps: withCanaries('src/site/steps/**/*.ts'),
  pagesAndComponents: withCanaries('src/site/pages/**/*.ts', 'src/site/components/**/*.ts'),

  // The tests of the site: specs and the data catalogues next to them.
  siteTests: withCanaries('tests/site/**/*.ts'),
  siteSpecs: withCanaries('tests/site/**/*.spec.ts'),

  // Everything that works with Playwright.
  playwrightCode: withCanaries('src/**/*.ts', 'tests/**/*.ts'),

  // The files that a tool loads by their default export.
  configFiles: withCanaries('*.config.ts'),
  reporter: withCanaries('src/framework/reporting/summary/summary-reporter.ts'),
};

// ---------------------------------------------------------------------------------------------------------------------
// 2. Forbidden syntax (`no-restricted-syntax`)
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Makes the value of `no-restricted-syntax` from the given selectors. A block passes its full list.
 * @param {...{ selector: string, message: string }} selectors
 * @returns {['error', ...{ selector: string, message: string }[]]}
 */
function restrictedSyntax(...selectors) {
  return ['error', ...selectors];
}

// --- Every TypeScript file ---

// A static member lives as long as the worker process, so one test can change what the next test sees.
const NO_STATIC_MEMBERS = {
  selector: ':matches(PropertyDefinition, MethodDefinition, AccessorProperty)[static=true]',
  message: 'No static members: keep state in an object that a fixture creates. For pure logic write a function outside the class.',
};

// A static block is code that runs when the file is loaded. It is hidden work with a hidden order.
const NO_STATIC_BLOCKS = {
  selector: 'StaticBlock',
  message: 'No static blocks: do the work in a constructor or in a fixture.',
};

// An enum is extra run-time code with its own rules. A union of strings is checked the same way and costs nothing.
const NO_ENUMS = {
  selector: 'TSEnumDeclaration',
  message: "No enums: write a union of strings (type Suite = 'smoke' | 'regression') or an `as const` object.",
};

// `let` at the top of a file is one value for all the tests of a worker process, the same as a static field.
// The selector sees only `let` and `var`. A `const` list that code fills later is the same mistake, and only a review finds it.
const NO_MODULE_VARIABLES = {
  selector: 'Program > VariableDeclaration[kind=/^(let|var)$/], Program > ExportNamedDeclaration > VariableDeclaration[kind=/^(let|var)$/]',
  message:
    'No `let` or `var` at the top of a file: all the tests of a worker share it. ' +
    'Write `const`, or keep the value in an object that a fixture creates.',
};

// `no-restricted-imports` reads only the `import` lines at the top of a file. `import()` would go around every layer rule.
const NO_DYNAMIC_IMPORTS = {
  selector: 'ImportExpression',
  message: 'No import(): write an `import` line at the top of the file, where the layer rules can read it.',
};

// A default export has no name of its own, so the same thing gets different names in different files.
// The three parts of the selector are the three ways to write one.
const NO_DEFAULT_EXPORTS = {
  selector: 'ExportDefaultDeclaration, ExportSpecifier[exported.name="default"], ExportAllDeclaration[exported.name="default"]',
  message: 'No default exports: export the class or the function by its name.',
};

// The rule `explicit-member-accessibility` (part 4) finds the keyword `public` everywhere except one place:
// a constructor parameter that is not `readonly`. There it lets the keyword stay, because the keyword makes the field.
const NO_PUBLIC_PARAMETERS = {
  selector: 'TSParameterProperty[accessibility="public"][readonly=false]',
  message:
    'No `public` keyword: write `readonly name: string` in the constructor. ' +
    'A field that must change is declared in the class body, without the keyword.',
};

const TYPESCRIPT_SYNTAX = [
  NO_STATIC_MEMBERS,
  NO_STATIC_BLOCKS,
  NO_ENUMS,
  NO_MODULE_VARIABLES,
  NO_DYNAMIC_IMPORTS,
  NO_PUBLIC_PARAMETERS,
];

// --- Network safety: everywhere outside the framework ---

// A route of a test runs before the write guard and can let a write request go to the live site.
const NO_NETWORK_CONTROL = {
  selector: 'CallExpression[callee.property.name=/^(route|unroute|unrouteAll|routeFromHAR|routeWebSocket|setOffline)$/]',
  message:
    'Do not change the network here: this call can switch off the write guard that protects the live site. ' +
    'A step that must cut the network takes a NetworkLock through its constructor.',
};

// `route.continue()` sends a request to the server without asking the write guard. `route.fulfill()` fakes an answer.
const NO_ROUTE_ANSWERS = {
  selector: 'MemberExpression[property.name=/^(continue|fulfill)$/]',
  message:
    'Do not answer a request here: route.continue() and route.fulfill() go around the write guard. ' +
    'Network code lives in src/framework.',
};

// `page.request.post(…)` and the `request` fixture send a request from Node.js, not from the browser.
// The write guard watches only the browser, so it cannot stop such a request.
const NO_API_REQUESTS = {
  selector:
    'CallExpression[callee.property.name=/^(post|put|patch|delete|fetch)$/]' +
    ':matches([callee.object.name="request"], [callee.object.property.name="request"])',
  message:
    'Do not send a request from the code: it does not go through the browser, so the write guard cannot stop it. ' +
    'Do the action on the page, as a user does.',
};

const NETWORK_SYNTAX = [NO_NETWORK_CONTROL, NO_ROUTE_ANSWERS, NO_API_REQUESTS];

// --- Spec files of the site ---

/** The fixtures that a test must not ask for: the browser, the report, the log and the raw data access. */
const LOW_LEVEL_FIXTURES = ['page', 'context', 'browser', 'request', 'report', 'testLog', 'sql', 'writeGuard'];

// The first parameter of a test callback is the list of fixtures. A page fixture has a name that ends in `Page`.
// The selector takes any function of a spec, so a hook or a fixture that is written in a spec is covered too.
const NO_LOW_LEVEL_FIXTURES = {
  selector: `:function > ObjectPattern:first-child > Property[key.name=/^(${LOW_LEVEL_FIXTURES.join('|')})$|Page$/]`,
  message: 'A test takes only step classes and test data from the fixtures. Work with the page in a step class.',
};

// A step made in a test has no screenshot and no log line. A step is a method of a step class.
const NO_TEST_STEP_IN_TESTS = {
  selector: 'MemberExpression[object.name="test"][property.name="step"]',
  message: 'No test.step in a test: call a method of a step class. Its @step decorator opens the step.',
};

// The `report` field of a step class is public only because the @step decorator reads it.
const NO_REPORT_IN_TESTS = {
  selector: 'MemberExpression[property.name="report"]',
  message: 'A test does not use the report: call a method of a step class. Its @step decorator writes to the report.',
};

// A locator in a test means that the test knows how the page is built.
const NO_LOCATOR_IN_TESTS = {
  selector: 'MemberExpression[property.name="locator"]',
  message: 'A test does not use locators: add a method to a step class and call it.',
};

// Fixtures are the only place where objects are created.
const NO_NEW_IN_TESTS = {
  selector: 'NewExpression',
  message: 'A test does not create objects: ask for the step class or the data in the fixture list of the test.',
};

// `expect`, `expect.poll`, `expect.soft` and `test.expect`. A check with a clear name in a step class reads better.
const NO_EXPECT_IN_TESTS = {
  selector:
    'CallExpression[callee.name="expect"], CallExpression[callee.object.name="expect"], ' +
    'MemberExpression[object.name="test"][property.name="expect"]',
  message: 'A test does not call expect: write the check as a method of a step class and name it expect<Something>.',
};

// --- Code that lets a test pass for the wrong reason ---

/** A caught error is a failed check that nobody sees: the method ends in the usual way, and the test stays green. */
const NO_TRY_CATCH = {
  selector: 'TryStatement',
  message:
    'No try/catch here: a caught error hides a failed action or a failed check, and the test stays green. ' +
    'Let the error fail the test. Clean-up belongs in a fixture.',
};

/** The same in the form of a promise: `await action().catch(() => undefined)`. */
const NO_PROMISE_CATCH = {
  selector: 'CallExpression[callee.property.name="catch"]',
  message: 'No .catch(…) here: it swallows the error of an action or of a check, and the test stays green. Let the error fail the test.',
};

/**
 * The other ways to lose the error of a promise. The second argument of `then` is `.catch` in other words.
 * `Promise.allSettled` never fails, and `Promise.any` and `Promise.race` are content with one promise of the list.
 */
const NO_PROMISE_SHORTCUTS = {
  selector: 'CallExpression[callee.property.name="then"], CallExpression[callee.object.name="Promise"][callee.property.name=/^(allSettled|any|race)$/]',
  message:
    'No .then(…), Promise.allSettled, Promise.any or Promise.race here: each of them can drop the error of an action or of a check, ' +
    'and the test stays green. Write `await` for every promise.',
};

const FALSE_GREEN_SYNTAX = [NO_TRY_CATCH, NO_PROMISE_CATCH, NO_PROMISE_SHORTCUTS];

/**
 * Code that decides which tests exist. Inside a test callback the plugin rule `no-conditional-in-test` finds a branch.
 * Around the callback nothing does: `if (formCase.slow) continue;` in the loop over a case list, or a `filter` on the list,
 * makes fewer tests run, and a run with fewer tests is still green.
 */
const NO_TEST_SELECTION = {
  selector:
    'IfStatement, SwitchStatement, ConditionalExpression, ExpressionStatement > LogicalExpression, ' +
    'WhileStatement, DoWhileStatement, BreakStatement, ContinueStatement, ' +
    'CallExpression[callee.property.name=/^(filter|slice|splice)$/]',
  message:
    'A spec registers every case of its list on every run. A branch, a loop with a condition, break, continue, filter or slice ' +
    'makes fewer tests run, and the run is still green. Two behaviours are two case lists.',
};

/**
 * Marks that change what a red test means. `test.fail` turns a failing test green. `describe.configure` can add retries,
 * and `test.slow` and `test.setTimeout` raise a time limit for one test. The same calls on `testInfo` are found too.
 */
const NO_TEST_MARKS = {
  selector: 'MemberExpression[property.name=/^(fail|slow|setTimeout|configure)$/]',
  message:
    'No test.fail, test.slow, test.setTimeout or describe.configure in a spec: they let a test fail, or hide a test that is slow ' +
    'or fails sometimes. The limits are set once in playwright.config.ts. A site problem goes to docs/site-findings.md.',
};

const SPEC_SYNTAX = [
  NO_LOW_LEVEL_FIXTURES,
  NO_TEST_STEP_IN_TESTS,
  NO_REPORT_IN_TESTS,
  NO_LOCATOR_IN_TESTS,
  NO_NEW_IN_TESTS,
  NO_EXPECT_IN_TESTS,
  ...FALSE_GREEN_SYNTAX,
  NO_TEST_SELECTION,
  NO_TEST_MARKS,
];

// --- Step classes ---

/**
 * What code can do to an element through its locator. A control has a method for each thing a user does,
 * and the method writes to the log. `evaluate…` is on the list because it runs any script on the element.
 */
const LOCATOR_ACTIONS = [
  'click',
  'dblclick',
  'tap',
  'hover',
  'fill',
  'clear',
  'type',
  'pressSequentially',
  'press',
  'check',
  'uncheck',
  'setChecked',
  'selectOption',
  'selectText',
  'setInputFiles',
  'dragTo',
  'focus',
  'blur',
  'scrollIntoViewIfNeeded',
  'evaluate',
  'evaluateAll',
  'evaluateHandle',
  'dispatchEvent',
];

/** The body of a class whose name ends in `Steps`, and the mark of a member that is not private or protected. */
const STEP_CLASS_BODY = ':matches(ClassDeclaration, ClassExpression)[id.name=/Steps$/] > ClassBody';
const PUBLIC_MEMBER = '[accessibility!="private"][accessibility!="protected"][key.type!="PrivateIdentifier"]';

// A public method without @step does its work outside every step: no title, no screenshot, no log line.
// `> Decorator` looks only at the decorators of the method itself, not at code inside the method.
// The second selector closes the way around: a function in a field cannot take a method decorator.
const STEP_METHODS_NEED_DECORATOR = {
  selector:
    `${STEP_CLASS_BODY} > MethodDefinition[kind="method"]${PUBLIC_MEMBER}:not(:has(> Decorator[expression.callee.name="step"])), ` +
    `${STEP_CLASS_BODY} > PropertyDefinition${PUBLIC_MEMBER}[value.type=/^(ArrowFunctionExpression|FunctionExpression)$/]`,
  message:
    "Every public method of a step class is one step of the report: write it as a method with @step('…'). " +
    'A helper must be private.',
};

// An object that a step class creates by itself is a hidden dependency: no fixture shows it, and nothing can replace it.
const NO_NEW_IN_STEPS = {
  selector: 'NewExpression',
  message: 'A step class does not create objects: take them through the constructor. Fixtures create and connect objects.',
};

// `test.step` here would open a step that the report of the framework does not know about.
const NO_TEST_STEP_IN_STEPS = {
  selector: 'MemberExpression[object.name="test"][property.name="step"]',
  message: "No test.step in a step class: mark the method with @step('…').",
};

// Matches `x.locator.click()` and longer chains like `x.locator.first().click()`.
// The selector reads the text of one call. A locator that was first put into a variable is not seen: only a review finds it.
const NO_ACTIONS_ON_LOCATORS = {
  selector:
    `CallExpression[callee.property.name=/^(${LOCATOR_ACTIONS.join('|')})$/] > MemberExpression.callee ` +
    'MemberExpression[property.name="locator"]',
  message:
    'Do not act on the locator of a control: call the method of the control, it also writes to the log. ' +
    'A locator is only for expect(…).',
};

/**
 * A branch in a step can skip the checks under it. The usual form is a guard before the checks:
 * `if (card === undefined) return;`. When the page is broken, the guard ends the method and the test is green.
 * The second and the third selector find the same thing without `if`: `ready && check()` and `ready ? check() : skip()`.
 * The last two find an optional call as a whole line: `this.banner?.close()` does nothing when there is no banner.
 * A choice of a value stays allowed: `toBe(topic === '' ? placeholder : topic)`.
 */
const NO_BRANCHES_IN_STEPS = {
  selector:
    'IfStatement, SwitchStatement, ' +
    'ExpressionStatement > :matches(LogicalExpression, ConditionalExpression), ' +
    'ExpressionStatement > AwaitExpression > :matches(LogicalExpression, ConditionalExpression), ' +
    'ExpressionStatement > ChainExpression, ExpressionStatement > AwaitExpression > ChainExpression',
  message:
    'A step does the same thing on every run. A branch (if, switch, `ready && check()`, `object?.check()`) can skip ' +
    'the checks under it, and the test stays green. Assert what must be true; two behaviours are two steps or two cases.',
};

/**
 * The ways to leave a step early that need no `if`. A loop with a condition can run zero times.
 * `break`, `continue` and a `return` in a loop of checks end the checks after the first item.
 * A step that reads a value still returns it as its last line: `return listing;` stays allowed outside a loop.
 */
const NO_EARLY_EXIT_IN_STEPS = {
  selector:
    'WhileStatement, DoWhileStatement, BreakStatement, ContinueStatement, ReturnStatement:not([argument]), ' +
    ':matches(ForStatement, ForOfStatement, ForInStatement) ReturnStatement',
  message:
    'A step runs every one of its lines. A loop with a condition (while, do), break, continue, a bare `return;` and a return ' +
    'inside a loop can leave before the checks, and the test stays green. Loop with `for…of` over a list that is never empty.',
};

/**
 * The message is what a person reads first when a check fails: it says what must be true, in the words of the scenario.
 * The second argument of `expect`, `expect.soft` and `expect.poll` is the message.
 */
const EXPECT_NEEDS_MESSAGE = {
  selector:
    'CallExpression[callee.name="expect"][arguments.length<2], ' +
    'CallExpression[callee.object.name="expect"][callee.property.name=/^(poll|soft)$/][arguments.length<2]',
  message: "Every expect of a step has a message that says what must be true: expect(value, 'The … must …'). The report shows it when the check fails.",
};

const STEPS_SYNTAX = [
  STEP_METHODS_NEED_DECORATOR,
  NO_NEW_IN_STEPS,
  NO_TEST_STEP_IN_STEPS,
  NO_ACTIONS_ON_LOCATORS,
  ...FALSE_GREEN_SYNTAX,
  NO_BRANCHES_IN_STEPS,
  NO_EARLY_EXIT_IN_STEPS,
  EXPECT_NEEDS_MESSAGE,
];

// ---------------------------------------------------------------------------------------------------------------------
// 3. Forbidden imports (`no-restricted-imports`)
// ---------------------------------------------------------------------------------------------------------------------
//
// The rule reads the text of an import, not the file behind it. So a layer is named twice:
// by its alias ('@site/pages') and by its folder in a relative path ('**/pages').
// A pattern works like a line of .gitignore: '@site/pages' also matches every file below it.

/**
 * Makes the value of `no-restricted-imports` from the given restrictions. A block passes its full list.
 * @param {...{ paths?: object[], patterns?: object[] }} restrictions
 * @returns {['error', { paths: object[], patterns: object[] }]}
 */
function restrictedImports(...restrictions) {
  return [
    'error',
    {
      paths: restrictions.flatMap((restriction) => restriction.paths ?? []),
      patterns: restrictions.flatMap((restriction) => restriction.patterns ?? []),
    },
  ];
}

// The framework can move to its own package only while it knows nothing about bamfunds.com.
const NO_SITE_LAYER = {
  patterns: [
    {
      group: ['@site', '**/site'],
      message: 'The framework knows nothing about the site. Pass what it needs through a constructor or through an option of a fixture.',
    },
  ],
};

// Code that tests import must not import the tests back.
const NO_TESTS = {
  patterns: [{ group: ['**/tests'], message: 'Code in src/ does not import from tests/: move the shared code to src/.' }],
};

// Random data belongs to the site layer, where its seed is set per test.
const NO_FAKER = {
  patterns: [
    {
      group: ['@faker-js/faker'],
      message: 'The framework does not make test data: a fixture of the site layer creates the Faker object.',
    },
  ],
};

// `**/framework/*` is a file inside the folder. The folder itself (its index file) stays allowed.
const NO_FRAMEWORK_INTERNALS = {
  patterns: [
    {
      group: ['**/framework/*'],
      message:
        "Import the framework only from '@framework'. A file inside it is private. " +
        'Export the thing from src/framework/index.ts when it is needed.',
    },
  ],
};

// A test with `Page` or `expect` in its hands does the work of a step class.
// The group names every package of Playwright, so 'playwright' or '@playwright/test/reporter' is not a way around.
const NO_PLAYWRIGHT = {
  patterns: [
    {
      group: ['@playwright/*', 'playwright', 'playwright-core'],
      message: "A test file does not use Playwright directly: import `test` from '@site/fixtures' and call step classes.",
    },
  ],
};

// The packages 'playwright' and 'playwright-core' give the same types as '@playwright/test', and 'playwright/test'
// gives the same `expect`. An editor sometimes picks one of them for an automatic import.
// The two rules below read only the name '@playwright/test', so the other names are closed in their layers.
const NO_OTHER_PLAYWRIGHT_PACKAGES = {
  patterns: [
    {
      group: ['playwright', 'playwright-core'],
      message: "Import Playwright only as '@playwright/test': the rules of this layer check that name.",
    },
  ],
};

// A step class describes what a user does. The browser is the business of pages and controls.
const ONLY_EXPECT_FROM_PLAYWRIGHT = {
  paths: [
    {
      name: '@playwright/test',
      allowImportNames: ['expect'],
      message: 'A step class works through pages and controls. It needs only `expect` from Playwright.',
    },
  ],
};

// Pages, components and controls say how to act and what to read. All the checks live in step classes.
const NO_EXPECT_FROM_PLAYWRIGHT = {
  paths: [
    {
      name: '@playwright/test',
      importNames: ['expect'],
      message: 'Pages and components never assert: give out the control, and write the check in a step class.',
    },
  ],
};

// A test that imports a page object can go around the step classes.
const NO_PAGE_OBJECTS = {
  patterns: [
    {
      group: ['@site/pages', '@site/components', '**/pages', '**/components'],
      message: 'A test file does not import pages or components: use the step classes that the fixtures give.',
    },
  ],
};

// A page is used by step classes, not the other way round.
const NO_STEPS = {
  patterns: [
    {
      group: ['@site/steps', '**/steps'],
      message: 'Pages and components do not know about step classes: a step class uses a page.',
    },
  ],
};

// Controls, base classes and the framework `test` are for the site layer. A test needs only the scenario card.
const ONLY_SCENARIO_FROM_FRAMEWORK = {
  paths: [
    {
      name: '@framework',
      allowImportNames: ['scenario', 'Scenario', 'ScenarioCard', 'Severity', 'Suite'],
      message: "A test file takes only `scenario` and its types from the framework. `test` comes from '@site/fixtures'.",
    },
  ],
};

// ---------------------------------------------------------------------------------------------------------------------
// 4. Rules that are switched on by name
// ---------------------------------------------------------------------------------------------------------------------

/**
 * For every TypeScript file, on top of the presets of typescript-eslint.
 * @type {import('eslint').Linter.RulesRecord}
 */
const TYPESCRIPT_RULES = {
  // A promise that nobody waits for is the classic reason for a test that fails sometimes.
  '@typescript-eslint/no-floating-promises': 'error',

  // `names.forEach(async (name) => { await expect(…) })` starts every check and waits for none: the method ends first.
  // This rule is in the strict preset already. It is named here, so a canary proves it.
  '@typescript-eslint/no-misused-promises': 'error',

  // `import type` shows at once that an import is erased and loads nothing at run time.
  // The rule also forbids `import('…').Type`, a type that no import rule can see.
  '@typescript-eslint/consistent-type-imports': 'error',

  // The return type of an exported function and of a public method is a contract. It must not change by accident.
  '@typescript-eslint/explicit-module-boundary-types': 'error',

  // Members are public by default, as in the TypeScript handbook. The keyword `public` is noise.
  '@typescript-eslint/explicit-member-accessibility': ['error', { accessibility: 'no-public' }],

  // `any` switches the type check off for everything that the value touches. `unknown` plus a check is the safe form.
  // This rule and the next one are in the strict preset already. They are named here, so a canary proves them.
  '@typescript-eslint/no-explicit-any': 'error',

  // `value!` hides a possible `undefined` from the compiler. Check the value, or give it a default with `??`.
  '@typescript-eslint/no-non-null-assertion': 'error',

  // A private field that is set only in the constructor must say so. Then nobody changes it later by accident.
  '@typescript-eslint/prefer-readonly': 'error',

  // One class per file, so the name of a file says what is inside.
  'max-classes-per-file': ['error', 1],

  // A Playwright fixture without dependencies must be written as `async ({}, use) => …`. Any other empty pattern is a mistake.
  'no-empty-pattern': ['error', { allowObjectPatternsAsParameters: true }],
};

/**
 * For every file that works with Playwright, on top of the preset of eslint-plugin-playwright.
 * @type {import('eslint').Linter.RulesRecord}
 */
const PLAYWRIGHT_RULES = {
  // Waiting. A fixed pause is too long on a fast day and too short on a slow one.
  'playwright/no-wait-for-timeout': 'error',
  // A locator with a web-first assertion waits on its own and gives a better error.
  'playwright/no-wait-for-selector': 'error',
  // A page with analytics is never idle, so `networkidle` waits for a random moment.
  'playwright/no-networkidle': 'error',
  // `force` clicks an element that a user cannot click. The test then passes on a broken page.
  'playwright/no-force-option': 'error',

  // Locators follow what a user sees: role, label, text. The allowed exception is '..' (the parent element):
  // the site has no test ids, and a block is sometimes found as the parent of its title.
  // The rule cannot see a template literal with an expression. src/site/pages/leadership-page.ts uses one once,
  // for a CSS locator, and has its own comment that says why.
  'playwright/no-raw-locators': ['error', { allowed: ['..'] }],
  // `locator('[role=…]')` and friends have a readable form: getByRole, getByLabel, getByPlaceholder.
  'playwright/prefer-native-locators': 'error',
  // An element handle points at one DOM node and breaks when the page draws again.
  'playwright/no-element-handle': 'error',
  // `$eval` is the same handle idea. `locator.evaluate` waits for the element first.
  'playwright/no-eval': 'error',

  // Assertions. `expect(await x.isVisible()).toBe(true)` checks one moment. `expect(x).toBeVisible()` waits.
  'playwright/prefer-web-first-assertions': 'error',
  // An async assertion without `await` passes before it has checked anything.
  'playwright/missing-playwright-await': 'error',
  // `expect(value);` with no matcher after it checks nothing. The rule is in the preset; it is named here, so a canary proves it.
  'playwright/valid-expect': 'error',
  // Every test checks something. A call of a method named expect<Something> counts: checks live in step classes.
  // The rule looks only at the last name of a call, so `contactForm.expectErrors(…)` matches the pattern.
  'playwright/expect-expect': ['error', { assertFunctionPatterns: ['^expect[A-Z]'] }],
  // A test with `if` is two tests, and nobody knows which one ran.
  'playwright/no-conditional-in-test': 'error',
  // A check inside a condition may never run.
  'playwright/no-conditional-expect': 'error',

  // Leftovers. `test.only` in a commit makes a green run of one test.
  'playwright/no-focused-test': 'error',
  // A skipped test looks like coverage. `fixme` is the same thing with another name.
  'playwright/no-skipped-test': ['error', { disallowFixme: true }],
  // `page.pause()` stops a run on CI until the timeout.
  'playwright/no-page-pause': 'error',
  // A test in a comment is dead code that looks like a plan.
  'playwright/no-commented-out-tests': 'error',
  // A title written in the spec must be a real one: not empty, no spaces around, no word "test" in front.
  'playwright/valid-title': 'error',
};

/**
 * The rules that this file switches on by name.
 * scripts/check-lint-rules.mjs reads the list: every rule here needs a canary that makes it fire.
 */
export const NAMED_RULES = [...Object.keys(TYPESCRIPT_RULES), ...Object.keys(PLAYWRIGHT_RULES)];

/**
 * The rules that ESLint itself marks as recommended.
 *
 * The usual way is `js.configs.recommended` from the package `@eslint/js`. ESLint 10 no longer installs it,
 * and it is not a dependency of this project. The package is generated from the same `recommended` mark that is read here.
 * The canaries in lint-canaries/scripts/ fail when this function stops giving rules.
 */
function recommendedCoreRules() {
  const recommended = [...builtinRules].filter(([, rule]) => rule.meta?.docs?.recommended === true);
  return Object.fromEntries(recommended.map(([name]) => [name, /** @type {const} */ ('error')]));
}

/**
 * The global names of Node.js that a script may use. Add a name here when a script needs one more.
 * The usual package `globals` is here only as a dependency of a plugin, so this short list is written by hand.
 */
const NODE_GLOBALS = Object.fromEntries(
  [
    'console',
    'process',
    'Buffer',
    'URL',
    'URLSearchParams',
    'fetch',
    'AbortController',
    'AbortSignal',
    'TextDecoder',
    'TextEncoder',
    'structuredClone',
    'setTimeout',
    'clearTimeout',
    'setInterval',
    'clearInterval',
    'setImmediate',
    'clearImmediate',
    'queueMicrotask',
  ].map((name) => [name, /** @type {const} */ ('readonly')]),
);

// ---------------------------------------------------------------------------------------------------------------------
// 5. The configuration
// ---------------------------------------------------------------------------------------------------------------------

export default defineConfig(
  // Generated folders, and the canaries: they break the rules on purpose, so the normal run must not see them.
  // `docs/test-report/` is the copy of a report that scripts/save-report.mjs keeps in the repository.
  // A report with a trace has the script files of the trace viewer in it, and ESLint lints every `.js` file it finds.
  globalIgnores(['test-results/', 'test-report/', 'blob-report/', 'playwright-report/', 'docs/test-report/', `${CANARY_ROOT}/`]),

  { name: 'project/eslint-recommended', rules: recommendedCoreRules() },

  {
    name: 'project/scripts',
    files: FILES.scripts,
    languageOptions: { globals: NODE_GLOBALS },
  },

  {
    // The presets need type information, so they are only for TypeScript files.
    // `projectService` takes the types from tsconfig.json, with the aliases `@framework` and `@site/*`.
    name: 'project/typescript-presets',
    files: FILES.typescript,
    extends: [tseslint.configs.strictTypeChecked, tseslint.configs.stylisticTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },

  {
    name: 'project/playwright',
    files: FILES.playwrightCode,
    extends: [playwright.configs['flat/recommended']],
    rules: PLAYWRIGHT_RULES,
  },

  {
    // This block comes after the Playwright preset on purpose: the preset switches `no-empty-pattern` off,
    // and TYPESCRIPT_RULES switches it on again with the one exception that fixtures need.
    // The two lists of this block are the default. A file gets them when no layer block below gives its own list:
    // the offline tests of the test data in tests/site-data/, or a new folder that has no block yet.
    name: 'project/typescript',
    files: FILES.typescript,
    rules: {
      ...TYPESCRIPT_RULES,
      'no-restricted-syntax': restrictedSyntax(...TYPESCRIPT_SYNTAX, NO_DEFAULT_EXPORTS, ...NETWORK_SYNTAX),
      'no-restricted-imports': restrictedImports(NO_FRAMEWORK_INTERNALS),
    },
  },

  // --- Layers. A later block wins, so the order goes from a whole layer to its parts. ---

  {
    // The framework is the only place for network code, so NETWORK_SYNTAX is not in its list.
    name: 'layer/framework',
    files: FILES.framework,
    rules: {
      'no-restricted-syntax': restrictedSyntax(...TYPESCRIPT_SYNTAX, NO_DEFAULT_EXPORTS),
      'no-restricted-imports': restrictedImports(NO_SITE_LAYER, NO_TESTS, NO_FAKER),

      // The plugin reads the body of every `test.step` call as a part of a test. The framework has no tests:
      // its one `test.step` call is the step runner, and the runner must decide there when to take a screenshot.
      'playwright/no-conditional-in-test': 'off',
    },
  },

  {
    // The tests of the framework build small pages and objects by hand and look inside the framework.
    name: 'layer/framework-tests',
    files: FILES.frameworkTests,
    rules: {
      'no-restricted-syntax': restrictedSyntax(...TYPESCRIPT_SYNTAX, NO_DEFAULT_EXPORTS),
      'no-restricted-imports': 'off',
    },
  },

  {
    // The whole site layer takes the framework by its alias and never looks at the tests.
    // It has no syntax list of its own: the default list is right for fixtures, data, models, pages and components.
    name: 'layer/site',
    files: FILES.site,
    rules: {
      'no-restricted-imports': restrictedImports(NO_FRAMEWORK_INTERNALS, NO_TESTS),
    },
  },

  {
    // Pages and components say where things are. They do not check, and they do not know who uses them.
    name: 'layer/site-pages-and-components',
    files: FILES.pagesAndComponents,
    rules: {
      'no-restricted-imports': restrictedImports(
        NO_FRAMEWORK_INTERNALS,
        NO_TESTS,
        NO_STEPS,
        NO_EXPECT_FROM_PLAYWRIGHT,
        NO_OTHER_PLAYWRIGHT_PACKAGES,
      ),
    },
  },

  {
    // Step classes hold the actions and the checks in the words of a user.
    name: 'layer/site-steps',
    files: FILES.steps,
    rules: {
      'no-restricted-syntax': restrictedSyntax(...TYPESCRIPT_SYNTAX, NO_DEFAULT_EXPORTS, ...NETWORK_SYNTAX, ...STEPS_SYNTAX),
      'no-restricted-imports': restrictedImports(
        NO_FRAMEWORK_INTERNALS,
        NO_TESTS,
        ONLY_EXPECT_FROM_PLAYWRIGHT,
        NO_OTHER_PLAYWRIGHT_PACKAGES,
      ),

      // The @step decorator takes only a method that returns a promise. So a step is `async`
      // also when its check does not wait, for example when it compares two values that are already read.
      '@typescript-eslint/require-await': 'off',

      // The rule wants every `expect` inside a test body, and it knows a test body only by the shape of the code.
      // In a step class no `expect` is inside a test body. The rule passes a method of a class, but it reports correct code
      // of other shapes: a method of an object, a `function` in a field. The other rules about the body of a test
      // (expect-expect, no-conditional-in-test, no-conditional-expect) look only inside `test(…)`, so they are silent here.
      'playwright/no-standalone-expect': 'off',
    },
  },

  {
    // Everything in tests/site: the specs and the case lists next to them (`*.cases.ts`).
    name: 'layer/site-tests',
    files: FILES.siteTests,
    rules: {
      'no-restricted-imports': restrictedImports(NO_FRAMEWORK_INTERNALS, NO_PLAYWRIGHT, NO_PAGE_OBJECTS, ONLY_SCENARIO_FROM_FRAMEWORK),
    },
  },

  {
    // Only a spec gets the rules about the body of a test. A data file has no test in it.
    name: 'layer/site-specs',
    files: FILES.siteSpecs,
    rules: {
      'no-restricted-syntax': restrictedSyntax(...TYPESCRIPT_SYNTAX, NO_DEFAULT_EXPORTS, ...NETWORK_SYNTAX, ...SPEC_SYNTAX),
    },
  },

  // --- The two places where a tool asks for a default export. Their lists are the same lists without NO_DEFAULT_EXPORTS. ---

  {
    // Playwright loads a config file by its default export. A config file is outside the framework,
    // so the network rules stay in its list.
    name: 'default-export/config-files',
    files: FILES.configFiles,
    rules: {
      'no-restricted-syntax': restrictedSyntax(...TYPESCRIPT_SYNTAX, ...NETWORK_SYNTAX),
    },
  },

  {
    // Playwright creates a reporter from the default export of its file. This is the only default export of src/.
    // The file is a part of the framework, so its list has no network rules, the same as the list of 'layer/framework'.
    name: 'default-export/reporter',
    files: FILES.reporter,
    rules: {
      'no-restricted-syntax': restrictedSyntax(...TYPESCRIPT_SYNTAX),
    },
  },
);
