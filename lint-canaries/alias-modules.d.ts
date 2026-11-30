/**
 * Module names that exist only for the canaries.
 *
 * A canary must show that an import by alias is forbidden, for example '@site/pages/…' in a test.
 * An import of a real file would tie the canary to a file that its owner may rename.
 * So the canaries import these names. They have no code behind them, and nothing can run them.
 *
 * Keep the names different from every real file of src/site: a declared module wins over the alias of tsconfig.json.
 */
declare module '@site/pages/lint-canary';
declare module '@site/components/lint-canary';
declare module '@site/steps/lint-canary';
