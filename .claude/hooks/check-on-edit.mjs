// @ts-check
//
// Claude Code hook. It runs after every Edit or Write of the agent (see .claude/settings.json).
//
// What it does: when the agent changes a source file, the hook type-checks the project
// and lints the changed file. So the agent sees a broken rule at once, not at the end of its work.
//
// Exit codes:
//   0 = nothing to say.
//   2 = errors found. Claude Code shows the text from stderr to the agent,
//       so the agent has to fix the errors before it moves on.
//
// The hook is only for the agent. People and CI use `npm run check`.

import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const projectDir = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();

// Claude Code sends a JSON description of the tool call on stdin.
const input = JSON.parse(readFileSync(0, 'utf8'));
const filePath = String(input.tool_input?.file_path ?? '');
const relativePath = path.relative(projectDir, filePath);

const isTypeScript = /\.(ts|mts|cts)$/.test(filePath);
const isScript = /\.(js|mjs|cjs)$/.test(filePath);
// The canaries break the lint rules on purpose. `npm run lint:rules` checks them.
const isChecked =
  !relativePath.startsWith('..') && !relativePath.includes('node_modules') && !relativePath.startsWith('lint-canaries');

if ((!isTypeScript && !isScript) || !isChecked || !existsSync(filePath)) {
  process.exit(0);
}

const checks = [
  ...(isTypeScript ? [{ name: 'Type check', command: 'npx --no-install tsc --noEmit' }] : []),
  { name: 'ESLint', command: `npx --no-install eslint --max-warnings=0 ${JSON.stringify(relativePath)}` },
];

const problems = [];
for (const check of checks) {
  try {
    execSync(check.command, { cwd: projectDir, stdio: 'pipe' });
  } catch (error) {
    const failed = /** @type {{ stdout?: unknown, stderr?: unknown }} */ (error);
    const output = `${String(failed.stdout ?? '')}${String(failed.stderr ?? '')}`.trim();
    problems.push(`${check.name} failed (${check.command}):\n${output}`);
  }
}

if (problems.length > 0) {
  console.error(`Checks failed after the edit of ${relativePath}. Fix the code, do not turn off the rule.\n`);
  console.error(problems.join('\n\n'));
  process.exit(2);
}
