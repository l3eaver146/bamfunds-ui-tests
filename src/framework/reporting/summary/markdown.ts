/**
 * Small helpers that write Markdown in the dialect of GitHub.
 * They are pure functions: text in, text out.
 */

/**
 * Makes a text from a test safe inside one line of Markdown: a heading, a table cell, a list item.
 *
 * A backslash goes before every character that starts formatting, a link, an HTML tag or a table cell,
 * so a title like `a | b` or `<b>` is shown as it was written. Line breaks become spaces,
 * because a line break ends a table row.
 */
export function plainText(text: string): string {
  return text
    .replaceAll(/[\\`*_[\]<>|~&]/g, String.raw`\$&`)
    .replaceAll(/\s*[\r\n]+\s*/g, ' ')
    .trim();
}

/** One row of a table. The cells must be safe already: `plainText` hides the pipes of a text. */
export function tableRow(cells: readonly string[]): string {
  return `| ${cells.join(' | ')} |`;
}

/** A link to another file of the report. The brackets of the address are encoded: a bracket would end the link too early. */
export function link(text: string, target: string): string {
  const address = encodeURI(target).replaceAll('(', '%28').replaceAll(')', '%29');
  return `[${plainText(text)}](${address})`;
}

/** A picture from a file of the report. `description` is the text for a reader who cannot see the picture. */
export function image(description: string, target: string): string {
  return `!${link(description, target)}`;
}

/**
 * A block of text that is shown exactly as it is, for example an error message.
 * The fence is made longer than any row of backticks inside the text, so the text cannot close the block.
 */
export function codeBlock(text: string): string {
  const longestRun = Array.from(text.matchAll(/`+/g), (match) => match[0].length).reduce((longest, length) => Math.max(longest, length), 0);
  const fence = '`'.repeat(Math.max(3, longestRun + 1));
  return `${fence}text\n${text}\n${fence}`;
}
