// Clean canary: a script.
// It is plain JavaScript that uses the global names of Node.js, so `no-undef` must stay silent.
// The rules that need type information are only for TypeScript, so they must not run here at all.

import { readFileSync } from 'node:fs';

const controller = new AbortController();
const timer = setTimeout(() => {
  controller.abort();
}, 1000);
clearTimeout(timer);

const address = new URL(import.meta.url);
const text = readFileSync(address, 'utf8');

console.log(`${address.pathname}: ${String(text.length)} characters, ${String(process.argv.length)} arguments`);
