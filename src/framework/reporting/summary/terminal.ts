/**
 * The place where the reporter writes its one line at the end of a run.
 * It is an interface, so a self-test can give its own one and read the line back.
 */
export interface Terminal {
  /** A line for a person, on the standard output. */
  info(line: string): void;
  /** A line about a problem, on the standard error output. */
  error(line: string): void;
}
