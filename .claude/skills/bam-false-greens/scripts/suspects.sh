#!/usr/bin/env bash
# Lists the places where a test of this project could stay green while it checks nothing.
#
#   bash .claude/skills/bam-false-greens/scripts/suspects.sh
#
# The script only reads files. It opens no browser and no network, and it always ends with exit code 0.
# A line of the output is a question, not an error. The answer is in ../references/catalogue.md, under the same FG id.
# ESLint stops many of these forms in step classes and specs. This list is a second net for them,
# and the only net for the forms that ESLint cannot see: the lower layers, empty lists, loose matchers, negative checks.
# The reviewer has no shell: it runs the same patterns with its Grep tool.

set -u
cd "$(dirname "$0")/../../../.." || exit 0

STEPS=src/site/steps
SPECS=tests/site
PLACES="src/site/pages src/site/components"
READERS="$PLACES src/site/models src/framework/controls src/framework/pages"

# Prints a title and every line of the given folders that matches the pattern. A line that is only a comment is left out.
suspects() {
  local title=$1 pattern=$2
  shift 2
  echo
  echo "== $title"
  grep -rnE --include='*.ts' -e "$pattern" "$@" | grep -vE '^[^:]+:[0-9]+: *(//|/\*|\*)' || echo "   nothing found"
}

suspects 'FG-01  ways around the checks: a loop with a condition, break, continue, a bare return (lint stops them too)' \
  '(^|[^a-zA-Z])(while|do) *[({]|(^|[^a-zA-Z])(break|continue);|^ +return;' $STEPS $SPECS
suspects 'FG-02  ways to drop an error: .then, allSettled, finally (lint stops them too)' \
  '\.then\(|allSettled|finally' $STEPS $SPECS
suspects 'FG-03  below the step classes: a caught error, a default value, a branch (lint is silent here)' \
  "(^|[^a-zA-Z])try([^a-zA-Z]|$)|\.catch\(|\?\? |\|\| |= ''|= \[\]|return (''|\[\]|null|undefined|false|0);|(^|[^a-zA-Z])if \(" $READERS
suspects 'FG-04, FG-05  loops and list methods in steps and specs: what if the list is empty?' \
  '(^|[^a-zA-Z])for \(|\.every\(|\.some\(|\.filter\(|\.map\(|\.forEach\(|\.reduce\(|\.includes\(' $STEPS $SPECS
suspects 'FG-09  an expected value that is read from the page in the same line' \
  '\.(to[A-Z][A-Za-z]*)\( *await ' $STEPS
suspects 'FG-11  checks of a typed value: is there also a check of what the page did with it?' \
  'toHaveValue\(' $STEPS
suspects 'FG-12  negative checks: where is the positive twin that proves the locator and the moment?' \
  'toBeHidden\(|toHaveCount\(0\)|\.not\.|toEqual\(\[\]\)|toBeFalsy\(|toBeNull\(|toBeUndefined\(|toBeEmpty\(' $STEPS
suspects 'FG-13  optional values in steps: can undefined reach an expect?' \
  '\?\.|\| undefined|\| null' $STEPS
suspects 'FG-14  matchers that are true for any object' \
  'toBeTruthy\(|toBeDefined\(|not\.toBeNull\(|not\.toBeUndefined\(' $STEPS
suspects 'FG-15  counts and comparisons that cannot be wrong' \
  'toBeGreaterThanOrEqual\(0\)|>= 0|toBeGreaterThan\(|toBeLessThan|toHaveLength\(' $STEPS
suspects 'FG-16  a locator that starts from the whole page, not from the header, the main part or the footer' \
  '(^|[^a-zA-Z.])page\.(getBy|locator)|\.page\(\)\.' $PLACES
suspects 'FG-16  an element chosen by its position: is the position the scenario, or a way around two matches?' \
  '\.first\(\)|\.last\(\)|\.nth\(|\.at\(' $STEPS $PLACES
suspects 'FG-17  loose matchers in steps: is the full value known?' \
  'toContain\(|toContainText\(|toMatch\(|stringContaining|stringMatching|toHaveText\(/|toHaveURL\(/|toHaveAttribute\([^,]+, */' $STEPS
suspects 'FG-17  names without "exact: true" in pages and components: is the name a part of another name on the site?' \
  "getByText\(('[^']*'|\"[^\"]*\"|[a-zA-Z.]+)\)|getBy(Role|Label)\([^)]*name: ('[^']*'|[a-zA-Z.]+) *\}\)|getBy(Role|Label)\([^)]*\{ *name *\}\)" $PLACES
suspects 'FG-18  values read at one moment in steps (no wait, no retry): what waited before this line?' \
  '\.count\(\)|\.isVisible\(\)|\.isHidden\(\)|\.textContent\(\)|\.innerText\(\)|\.allTextContents\(\)|\.getAttribute\(|\.all\(\)|expect\(this\.[a-zA-Z.]+\(\)' $STEPS
suspects 'FG-08  marks, limits and filters that make fewer tests run, or let one fail' \
  'test\.(skip|fixme|fail|only|slow|setTimeout)|describe\.(skip|fixme|only|configure)|\.filter\(|\.slice\(|retries|timeout' $SPECS

echo
echo '== FG-07  step methods named expect… with no expect inside'
awk '
  function report() { if (method != "" && checks == 0) { print "   " file ": " method "() has no expect"; found = 1 } }
  FNR == 1 { report(); method = ""; file = FILENAME }
  /^ *(\/\/|\/\*|\*)/ { next }
  /^  (private )?(async )?[a-zA-Z]+\(.*\): Promise/ {
    report(); method = ""; checks = 0
    if (match($0, /expect[A-Z][A-Za-z]*\(/)) { method = substr($0, RSTART, RLENGTH - 1) }
    next
  }
  /(^|[^a-zA-Z.])expect(\(|\.poll|\.soft|$)/ { checks++ }
  END { report(); if (!found) print "   nothing found" }
' $STEPS/*.ts

echo
echo '== FG-08  the number of tests must not go down without a reason'
echo "   $(grep -rhoE "id: '[A-Z]{2}-[0-9]{2}'" $SPECS | sort -u | wc -l | tr -d ' ') scenario ids in $SPECS"
echo "   $(grep -oE '\b[A-Z]{2}-[0-9]{2}\b' docs/test-scenarios.md | sort -u | wc -l | tr -d ' ') scenario ids in docs/test-scenarios.md"
echo '   Compare both with the line "Total" of: npx playwright test --project=chromium --list'
