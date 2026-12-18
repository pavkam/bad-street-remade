import type { FlowStep } from '../game/index.js';
import type { Session } from '../session/index.js';

/** The opening, title menu and transitions out of the demo. */
export interface Lobby {
  open(): Promise<void>;
  choose(): Promise<Session | undefined>;
  offerStreet(streetId: number): void;
  readonly furthestStreetId: number;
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
    { readonly rank: number; readonly letters: number; readonly idlePolls: number } | undefined;
  show(score?: number): Promise<FlowStep>;
}
