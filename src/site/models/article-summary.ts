/** What an article card of the News & Insights page shows, and where it leads. */
export interface ArticleSummary {
  readonly title: string;
  /** The address of the article, as it is written in the link of the card. */
  readonly path: string;
}
