import type { FlowStep, PlayKeys, Session } from '../game/index.js';

/** The painted and clickable Back button under the standings, in canvas percentages. */
export const SCORE_BACK = { left: 3.75, top: 90, width: 40, height: 7.5 } as const;

/** Granny shouts this from the standings. Clicking the bubble shares the score, in canvas percentages. */
export const SHARE_BUBBLE = { left: 73.5, top: 49, width: 26, height: 25 } as const;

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
  /** Unlock the menu's choices up to a reached street, in the menu's order. */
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

/** Where the player's own scores stay between visits. The scores a new game starts with are not in it. */
export interface ScoreStore {
  /** Best first. */
  read(): readonly HighScore[];
  write(scores: readonly HighScore[]): void;
}

/** The keys a player chose: one of the game's sets by its name, or their own. */
export interface SavedKeys {
  readonly choice: string;
  /** The player's own keys, also while they play with another set. */
  readonly own?: PlayKeys | undefined;
  /** Their own keys lie in a cross, with the attack in the middle. */
  readonly cross?: boolean | undefined;
}

/** Where the choice of keys stays between visits. */
export interface KeyStore {
  read(): SavedKeys | undefined;
  write(saved: SavedKeys): void;
}

/** What came of sharing a score, when nothing but the game can say so. */
export type ShareResult = 'copied' | 'failed';

/** One game's top ten. Showing the table without a score skips ranking and name entry. */
export interface HighScores {
  readonly rows: readonly HighScore[];
  readonly leader: HighScore;
  readonly entry:
    | { readonly rank: number; readonly letters: number; readonly idleMilliseconds: number }
    | undefined;
  /**
   * The score that the standings on screen offer to share: the one just made, or the player's best when
   * they were opened from a menu. Undefined while there is nothing to share.
   */
  readonly shareable: number | undefined;
  /** The score to share when this place, in percentages of the game canvas, is on the Share bubble. */
  shareAt(x: number, y: number): number | undefined;
  /** Let the bubble say what came of sharing. */
  tellShared(result: ShareResult): void;
  /** Click or hover the way out of a finished game's standings. */
  point(x: number, y: number, activate: boolean): boolean;
  /** Queue the standings with a Back button, leaving the active street intact. */
  showTable(): void;
  /** The standings opened from a menu have left the screen. */
  closeTable(): void;
  show(score?: number): Promise<FlowStep>;
}
