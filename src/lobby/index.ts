import type { FlowStep, Session } from '../game/index.js';

/** The painted and clickable Back button under the standings, in canvas percentages. */
export const SCORE_BACK = { left: 3.75, top: 90, width: 40, height: 7.5 } as const;

/** The opening, title menu and transitions out of the demo. */
export interface Lobby {
  /** Start the sound and a fresh panel. The title menu follows at once. */
  open(): void;
  choose(): Promise<Session | undefined>;
  /** Offer resume and settings without starting a new session. */
  pause(): Promise<FlowStep>;
  /** Hover or select a visible row, in percentages of the game canvas. */
  point(x: number, y: number, activate: boolean): boolean;
  /** The address a picture on the visible menu leads to, at a place in percentages of the game canvas. */
  linkAt(x: number, y: number): string | undefined;
  /** Unlock the menu choice of a reached street, up to the seventh of the menu's order. */
  offerStreet(streetIndex: number): void;
  /** Put the menu's choice on a zero-based place in its order of streets, as far as it offers them. */
  chooseStage(place: number): void;
  /** Highest selectable zero-based place in the menu's order of streets: the last one in god mode. */
  readonly furthestStage: number;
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
  /** Queue the standings with a Back button, leaving the active street intact. */
  showTable(): void;
  show(score?: number): Promise<FlowStep>;
}
