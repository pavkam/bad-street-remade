import type { FlowStep, Session } from '../game/index.js';

/** The opening, title menu and transitions out of the demo. */
export interface Lobby {
  open(): Promise<void>;
  choose(): Promise<Session | undefined>;
  /** Unlock a menu choice for a reached list position, up to the seventh street. */
  offerStreet(streetIndex: number): void;
  /** Highest selectable zero-based position in the street list. */
  readonly furthestStreetIndex: number;
  checkDemoExit(): Promise<FlowStep>;
  finishDemo(): Promise<void>;
}

/** A ranked score and the initials shown beside it. */
export interface HighScore {
  readonly name: string;
  readonly score: number;
}

/** One game's top ten. Showing the table without a score skips ranking and name entry. */
export interface HighScores {
  readonly rows: readonly HighScore[];
  readonly leader: HighScore;
  readonly entry:
    | { readonly rank: number; readonly letters: number; readonly idleMilliseconds: number }
    | undefined;
  /** Inspect the standings from the menu without starting a session. */
  browse(): Promise<void>;
  show(score?: number): Promise<FlowStep>;
}
