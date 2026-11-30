# Lint canaries

The files in this folder break the lint rules of the project **on purpose**. They are not a part of the tests,
and nothing runs them. They exist to prove that every architecture rule of `eslint.config.mjs` really fires.

- The folder has the same layout as the project (`src/framework`, `src/site/steps`, `tests/site`, `scripts`, …),
  so a canary gets the same rules as the real code of its layer.
- A line that breaks a rule ends with a marker: `// expect-lint: <rule id>`.
  Two messages on one line are two ids with a comma between them.
- A file without markers is a clean canary: correct code of its layer, which must get no message.
  Its name starts with `clean`.
- `npx eslint .` ignores the folder. `npm run lint:rules` (`node scripts/check-lint-rules.mjs`) lints only this folder
  and fails when a marker gets no message, or a message has no marker.

## Why some mistakes are repeated

A layer block of `eslint.config.mjs` replaces the list of forbidden syntax of the block before it.
So a layer can lose a shared rule, for example "no enums", and the other layers will not show it.
For this reason every layer with its own list repeats the shared mistakes (`bad-shared-rules…`, `bad.config.ts`,
`bad-site.ts`, the canary of the reporter), and the script demands a line for every message of every list.

## When you change the rules

- A new rule or a new selector: add a line that breaks it to the canaries of every layer that gets it.
  The script tells you which layer has no such line.
- A new layer: add a block to `eslint.config.mjs` with the helper `withCanaries`, a folder here with a `bad…`
  and a `clean…` file, and a line to `LAYERS` in the script.
- Never fix a canary to make the script green. A marker without a message means that a rule stopped working.
