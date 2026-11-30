import type { LeaderSummary } from './leader-summary';

/** The cards of the Leadership page as data: who is on the page and where each card leads. */
export class LeaderDirectory {
  constructor(private readonly leaders: readonly LeaderSummary[]) {}

  /** The leader with the given name. */
  byName(name: string): LeaderSummary {
    return this.only(
      this.leaders.filter((leader) => leader.name === name),
      `the name "${name}"`,
    );
  }

  /** The leader whose card leads to the given address. */
  byProfilePath(profilePath: string): LeaderSummary {
    return this.only(
      this.leaders.filter((leader) => leader.profilePath === profilePath),
      `the profile address "${profilePath}"`,
    );
  }

  private only(matches: readonly LeaderSummary[], what: string): LeaderSummary {
    const [leader] = matches;
    if (leader === undefined || matches.length !== 1) {
      throw new Error(`The Leadership page must have exactly one card with ${what}, but it has ${String(matches.length)}`);
    }
    return leader;
  }
}
