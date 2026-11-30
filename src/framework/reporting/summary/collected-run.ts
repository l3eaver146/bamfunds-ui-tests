import type { RunSummary } from './run-summary';

/** Where the content of a report file comes from: Playwright keeps an attachment in memory or in a file. */
export type EvidenceSource = { readonly body: Buffer } | { readonly file: string };

/** A screenshot or a log that the report keeps its own copy of. */
export interface EvidenceFile {
  /** Where the copy goes. The path starts at the report folder and uses `/`. */
  readonly path: string;
  readonly source: EvidenceSource;
}

/** Everything that `SummaryWriter` needs to write a report. */
export interface CollectedRun {
  readonly run: RunSummary;
  readonly files: readonly EvidenceFile[];
}
