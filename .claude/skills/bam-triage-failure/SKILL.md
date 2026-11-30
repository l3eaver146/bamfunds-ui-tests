---
name: bam-triage-failure
description: Find out why a test of the bamfunds.com suite failed and put the failure into exactly one class - site problem, site change, test bug, flake or environment - with evidence from the report and the test log. Drafts an entry F-n for docs/site-findings.md. Use when a site test is red, when the log has a line "Stopped a write request", when a test passes only sometimes or the report calls it flaky, and when the page shows something that the scenario does not expect.
argument-hint: [scenario id, failure message or path of a test log]
allowed-tools: Bash(grep *)
---

# Triage a failed test

**Input:** $ARGUMENTS

The result is one class, with evidence, and one action. A red test is doing its job: do not make it green before you know why it is red.

## Stop rules

- **Never change an expected value to match the site.** Show the person the scenario, the source and what the page shows. The person decides.
- **Never answer a failure with** more retries, a sleep, a longer limit, `.first()`, `force: true`, `try/catch` or a new guard rule.
- **A stopped write after the browser went offline is evidence that the form tried to send.**
  Do not add its address to `telemetry` in `src/site/site-info.ts` on your own.
- **Low load.** One run alone, then `--repeat-each=5 --retries=0`. A longer loop needs the person's yes.
- **You draft a finding.** A person repeats the steps by hand before the entry stays in the file.

## Live facts

The findings that are already written down:

!`grep -hE "^## F-[0-9]+" ${CLAUDE_SKILL_DIR}/../../../docs/site-findings.md`

Claude Code fills in the lines above when this guide loads. In another tool, run the command by hand from the project
root: the variable in it is the folder of this file.

## Procedure

1. **Read before you run.** `test-report/summary/tests/` has a page for each test: every step with its status and its picture.
   Next to it is `test-log.txt` (`time | LEVEL | SOURCE | message`): the `STEP` line `FAILED` has the message.
   The HTML report (`npm run report`) keeps the trace of a failed test.
2. **Find the failure in the two tables below.** They give the first guess and the first place to look.
3. **Run the test alone**, then five times: `npx playwright test --project=chromium -g "CF-08 " --repeat-each=5 --retries=0`.
   `--retries=0` switches off the one retry of the config, so every failure is counted. Write down how many of the 5 failed. The same data again: `DATA_SEED=` with the run seed from the annotation `data-seed`.
4. **Read the source.** The scenario in `docs/test-scenarios.md` says what must happen and where the value comes from.
   `docs/site-map.md` says what the page showed, and on which date.
5. **Look at the page** when its state is in doubt (`bam-look-at-page`), and compare the tree with `docs/site-map.md`.
6. **Choose exactly one class and act** (third table). Two classes at once mean that you do not know yet.
7. **Report** with the gate at the end.

## What the failure says

| The failure | What it means | Look first at |
|---|---|---|
| The message of a step, with "Expected" and "Received" | A check did its job: the page and the expectation differ | The source of the expected value |
| The message of a step, with "element(s) not found" | The locator finds nothing: the element is gone, renamed or late | The picture of the step; `docs/site-map.md` |
| "strict mode violation … resolved to N elements" | The locator finds more than one element | "Traps that are true on every page" in `docs/site-map.md` |
| `locator.click: Timeout 10000ms exceeded` | An action, not a check: the element is not there, is covered, or needs a state that no step waited for | The step before it |
| "The page tried to change data on the server. Stopped requests: …" | Every check passed, and the test failed at its end: a step made the site try to write | The `NET` warnings in the log: after which step? |
| "After the click on "Submit" the page must not try to send anything…" | Something was posted after the browser went offline | Is the form of this case still wrong at the click? Which address? |
| "The page must make its own reCAPTCHA request before the click" | The Contact Us page did not ask reCAPTCHA for a token within the limit | The network of the run; a bot check; a change of the page |
| "WriteGuard.sendAttempts() needs goOffline() first…" | Test bug: `expectNotSent()` ran without `submit()` before it | The spec |
| "Call startCountingInvalidEvents() first…" | Test bug: `expectBrowserRejectedEmail()` without `submit()`, or the wrong input | The spec; the step |
| "Step "…" was called inside step "…"" | Test bug: a `@step` method calls another one | Make the shared code a private method |
| "Scenario "…": a title must not have the "@" sign" | Test bug in a card. It is thrown when the file is read, so no test of the file runs | The card |
| "… has no "href" attribute" | A control that is built as a link is not a link on the page | The locator; the page |
| "The Leadership page must have exactly one card with …, but it has N" | N is 0: the card is gone or renamed. N is 2 or more: the name is not unique any more | The Leadership page |
| "A list of articles must have at least one article…", "… must show two lines …" | A reader refuses what the page shows | The page; the locator of the list or the card |
| "contact_requests: the data set … must have exactly one row", "StubSqlClient has no answer…" | The test data layer, not the site | `npx playwright test --project=self-test` |
| The summary says "flaky" and "Retries: 1" | The test failed, and its second attempt, in a new browser, passed. The run is green, and the failure still needs a class | The error on the page of the test is from the failed attempt; its steps, pictures and log are from the passed one. The HTML report has both attempts, with the trace of the failed one |
| An error of `page.goto`, or the page load takes 30 s | The site cannot be reached, it answers slowly, or it shows something else to this browser | The trace of the failed test, tab "Network": the time and the server address of each request. Class "environment" |

## `NET` lines of the test log

| Line | Level | Meaning |
|---|---|---|
| "The browser is offline now" | info | `submit()` switched lock 2 on. Every stopped write after this line is an attempt to send. |
| "Dropped a telemetry request: …" | info | Analytics, or a known report of another company's script. It is never counted. |
| "Stopped a page-load write request: …" | info | The page's own request at load (reCAPTCHA `reload`). `submit()` waits for it. |
| "Stopped a write request to another site: …" | info | Another company's script, before the browser went offline. A log line only. |
| "Stopped a write request: …" | WARN | Before offline: a write to the site, and the test fails at its end. After offline: an attempt to send, to any address, and `expectNotSent()` fails. |

## One class, one action

| Class | How to recognise it | Do |
|---|---|---|
| Site problem | Fails every time. The page shows what the task does not allow. A person can repeat it by hand. | Draft F-n (below). Keep the expectation. The test stays red. |
| Site change | Fails every time. The site changed, and the task does not forbid the new state. | Show the old and the new state, with dates. The person decides. Then correct `docs/site-map.md`. |
| Test bug | The site does what the scenario says. Our locator, step, data or expected value is wrong. | Fix our code. A new expected value needs its source shown. Then the gates of `bam-write-test`. |
| Flake | Passes and fails with no change of code. | Find the state that a step does not wait for, or what the tests share. Say how many runs of how many failed, before and after. |
| Environment | No network, no browser, a bot check, another page for this browser. | Change no code. Say what is wrong and how you checked it. |

Five green runs do not prove that a rare flake is gone: the report to `csp.withgoogle.com` came in 2 of 51 runs (decision 9).

A test that passes and fails with no change of code is a flake only when the site answered in time.
When the failed step is the page load, or the trace shows answers of several seconds, the class is "environment".
On 2026-11-29 one of the two server addresses of the site was several times slower than the other, and only the tests
whose browser got that address failed (`docs/site-map.md`, the last trap of "Every page").
The one retry of a site test is there for this case (decision 16). It is set once, in the config: it is never raised
for one test, and a test that it made "flaky" is triaged like a failed one.

## Entry for `docs/site-findings.md`

```markdown
## F-<n>: <one-line summary>

- **Requirement:** <the sentence of the task, or "not in the task: found while testing">
- **Steps:**
  1. ...
- **Expected:** <from the task, or from common practice with a source>
- **Actual:** <what the page shows>
- **Evidence:** <step picture, log line or trace of the report>
- **Seen on:** <date, browser>
- **Caught by:** `<scenario id>`, or "a study run" when no check of the suite covers it
- **Severity:** <high / medium / low> - <one line why>
```

The next number is the highest one in "Live facts" plus one. A number is never used again.

## Gate: show this

The class. The failure message. The log lines and the picture that support the class. "n of 5 failed".
The sentence of the scenario. How sure you are. What a person must check by hand. If you cannot choose between
a site problem and a test bug, say so and ask.

## Where the details are

| Question | Read |
|---|---|
| The two locks and the rules `site`, `telemetry`, `pageLoad` | `docs/architecture.md`, "The write guard"; `docs/decisions.md`, decision 9 |
| What each page showed, and when | `docs/site-map.md` |
| Where the report and the logs are | `README.md`, "Report" |
| The life of one test, and why a green test can fail at its end | `docs/architecture.md`, "The life of one test" |
