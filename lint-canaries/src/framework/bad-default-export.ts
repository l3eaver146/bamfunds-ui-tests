const answer = 42;

// The second way to write a default export: a name that is exported as `default`.
export { answer as default }; // expect-lint: no-restricted-syntax
