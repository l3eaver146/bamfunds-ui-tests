// A script is plain JavaScript for Node.js. It gets the rules that ESLint itself recommends.

// A value that nothing reads.
const unused = 1; // expect-lint: no-unused-vars

// A name that nothing declares. This is how a typo in a name looks.
console.log(notDeclared); // expect-lint: no-undef

// `document` exists in a browser, not in Node.js. The config knows only the global names of Node.js.
console.log(document.title); // expect-lint: no-undef

// An empty block is code that somebody forgot to write.
if (process.argv.length > 2) {} // expect-lint: no-empty
