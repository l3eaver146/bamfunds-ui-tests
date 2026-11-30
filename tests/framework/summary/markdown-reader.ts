/**
 * Reads Markdown back, so a self-test checks what a reader of the page gets:
 * the cells of a table and the targets of the links, not the raw text.
 */

/** A table as GitHub shows it: the titles of the columns and the cells of every row. */
export interface MarkdownTable {
  readonly header: readonly string[];
  readonly rows: readonly (readonly string[])[];
}

/** The first table of a page. A pipe with a backslash before it is text, not the end of a cell. */
export function tableOf(markdown: string): MarkdownTable {
  const [header = [], , ...rows] = markdown
    .split('\n')
    .filter((line) => line.startsWith('|'))
    .map((line) => cellsOf(line));
  return { header, rows };
}

/** The cells of one column, from the first row to the last. A row that has no such cell gives an empty text. */
export function columnOf(table: MarkdownTable, title: string): string[] {
  const index = table.header.indexOf(title);
  return table.rows.map((row) => row[index] ?? '');
}

/** The targets of every link and of every picture of a page, in the order they are written. */
export function linkTargetsOf(markdown: string): string[] {
  return Array.from(markdown.matchAll(/\]\(([^)]+)\)/g), (match) => match[1] ?? '');
}

/**
 * The blocks of a page under a heading, up to the next heading of the same level or of a higher one.
 * A block is the text between two empty lines. So a code block with an empty line inside comes back as two blocks.
 * For example `## Steps` ends at the next `## …` or `# …`, and not at a `### …` inside it.
 */
export function blocksUnder(markdown: string, heading: string): string[] {
  const level = heading.indexOf(' ');
  const blocks = markdown.trimEnd().split('\n\n');
  const start = blocks.indexOf(heading);
  if (start === -1) {
    return [];
  }
  const rest = blocks.slice(start + 1);
  const end = rest.findIndex((block) => /^#+ /.test(block) && block.indexOf(' ') <= level);
  return end === -1 ? rest : rest.slice(0, end);
}

function cellsOf(row: string): string[] {
  return row
    .split(/(?<!\\)\|/)
    .slice(1, -1)
    .map((cell) => cell.trim());
}
