import type { Player, PlayerName } from './player.js';

export type { Player, PlayerName, Stage } from './player.js';

/** The buttons a person or the demo player can hold. */
export type Button = 'up' | 'down' | 'left' | 'right' | 'attack';

/** The numbers a session is played by. */
export interface SessionRules {
  /** A game gives each player this many lives. */
  readonly startingLives: number;
  /** The most lives a player can hold; none is earned beyond it. */
  readonly maxLives: number;
  /** Points that land the score inside one of these bands (its first and last points) earn a life. */
  readonly extraLifeBands: readonly { readonly first: number; readonly last: number }[];
  /** What a life earned by the ones of the time bonus adds to its tens (see `Session.awardTimeBonus`). */
  readonly extraLifePoints: number;
}

/** What a session is made from. It knows nothing else of the game that plays it. */
export interface SessionOptions {
  readonly rules: SessionRules;
  /** The street every player starts on, which is also the stage number they start with. */
  readonly streetId: number;
  /** A player earned a life. */
  onExtraLife(): void;
}

/**
 * One playthrough, from its start until it is over or left: who plays, whose turn it is, what each
 * player has (lives, score, where they are) and the seconds left. It answers and changes that, and
 * knows nothing of the streets, the units, the screen or the sound: the game plays, tells the session
 * what happened and shows what it holds. Every playthrough has a session of its own.
 */
export interface Session {
  readonly players: readonly [Player, Player];
  /** Whose turn it is; nobody's in the demo. */
  readonly turn: PlayerName | undefined;
  /** The player whose turn it is; the first one's record in the demo. */
  readonly active: Player;
  /** The other player. */
  readonly alternate: Player;
  /** The stage clock: whole seconds left for the stage being played. */
  readonly secondsRemaining: number;
  /** Whether this is the demo: it plays itself, and nobody's lives, time or points count. */
  readonly isDemo: boolean;
  /** Whether two players play in turn. */
  readonly isTwoPlayerGame: boolean;
  /** Whether the player whose turn it is has no life left (read after `passTurn`). */
  readonly gameOver: boolean;

  /** A stage starts with this many seconds on the clock. */
  startClock(seconds: number): void;
  /** A frame passes: the countdown to the clock's next second runs down, to zero and no further. */
  passClockFrame(): void;
  /** One frame of the stage: when a second is up the clock runs down. Whether the time had run out before it. */
  updateClock(): boolean;
  /** The active player's first stage of the session: they play the street they start on. */
  startFirstStreet(): void;
  /** The active player goes on from a cleared street to this one. */
  moveOnTo(streetId: number): void;
  /** The active player died: one life less; whether none is left. */
  takeLife(): boolean;
  /** The turn goes to the other player if there is one with a life left; whether it did. */
  passTurn(): boolean;
  /** Adds points to the active player, and a life if they earn one; whether they did. */
  award(points: number): boolean;
  /** Pays the active player for the seconds left on the clock; whether a life came of it. */
  awardTimeBonus(seconds: number): boolean;
  /** The buttons a session that plays itself holds at this poll; undefined when a person plays. */
  readButtons(): ReadonlySet<Button> | undefined;
  /** Counts one poll of a session that ends by itself (the demo); whether its time is up. */
  timeIsUp(): boolean;
}
