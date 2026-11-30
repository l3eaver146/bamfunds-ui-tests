/** What a leader card of the Leadership page shows, and where it leads. */
export interface LeaderSummary {
  readonly name: string;
  readonly jobTitle: string;
  /** The address of the profile page, as it is written in the link of the card. */
  readonly profilePath: string;
}
