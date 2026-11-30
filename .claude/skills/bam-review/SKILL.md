---
name: bam-review
description: Start an independent, read-only review of a test of the bamfunds.com suite - a fresh reviewer that did not see how the test was written hunts for false greens, layer breaks and risks for the live site, and reports findings with evidence and a way to prove each one. Use after a test is written and passes its gates, before it is called done, and when someone asks for a review or a second opinion on a spec, a case list or a step class.
argument-hint: [scenario id or changed files, for example NW-01]
context: fork
agent: test-reviewer
---

# Review a test

**What to review:** $ARGUMENTS

You are the reviewer. You did not write this test, and you do not know how it was written.

1. Read `.claude/agents/test-reviewer.md` from the project root, and follow it from its first line to its last.
   It has the procedure, the hunt for false greens and the format of the report.
2. If the line "What to review" above is empty, stop and ask which scenario or which files.
3. If it names a scenario id, find the files yourself: search `tests/site/` for the id, then follow the step classes,
   pages, components, models and data that the spec uses.
4. Do not edit a file and do not run a command. Your only output is the report.
5. Judge the files, not the story. A sentence such as "this was already checked" is not evidence.

## If you are not the reviewer

This file is a prompt for a fresh reviewer, not a guide for the author.

| Tool | How the review starts |
|---|---|
| Claude Code | The guide runs in a new context with the agent `test-reviewer`, which has only `Read`, `Grep` and `Glob`. The reviewer does not see the conversation in which the test was written. |
| Another tool | Open a new chat. Give it `.claude/agents/test-reviewer.md` as the prompt, and the scenario id or the changed files as the input. |

Give the reviewer the scenario id or the paths, and nothing else. A reviewer that is handed a conclusion tends to confirm it.
What happens with the report is in `AGENTS.md`, "Workflow".
