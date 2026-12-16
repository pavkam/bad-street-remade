import { GameParameters } from './parameters.js';
import { StageClock } from './streets/stage-clock.js';
import { type Street, streetById } from './streets/street.js';
import type { Score } from './score.js';
import type { PanelName } from './ui/hud-layout.js';

/** Which player's turn it is on the panels: none before a game starts, then player one or two. */
export const PlayerOrdinal = { None: 0, First: 1, Second: 2 } as const;
export type PlayerOrdinal = (typeof PlayerOrdinal)[keyof typeof PlayerOrdinal];

/** The turn passes between the two players. */
export function otherPlayerOrdinal(ordinal: PlayerOrdinal): PlayerOrdinal {
  return ordinal === PlayerOrdinal.First ? PlayerOrdinal.Second : PlayerOrdinal.First;
}

/** The name of the panel of the player whose turn it is; none before a game starts. */
export function panelNameOf(ordinal: PlayerOrdinal): PanelName | undefined {
  if (ordinal === PlayerOrdinal.First) {
    return 'first';
  }

  return ordinal === PlayerOrdinal.Second ? 'second' : undefined;
}

/**
 * Where a player is with their street. A new game has `not-started` it; it is played (`held`) until
 * the last opponent is gone, then the clear delay counts down (`clearing`), and when the count runs
 * out the street is `finished`. Leaving a street that is clearing or finished leaves it `cleared`:
 * the player's next stage entry goes on to the next street. The recorded runs store this as one byte;
 * the tests read it through tests/adapters/stage-completion.mjs.
 */
export type StageCompletion =
  | { readonly kind: 'not-started' }
  | { readonly kind: 'held' }
  | { readonly kind: 'clearing'; readonly remaining: number }
  | { readonly kind: 'finished' }
  | { readonly kind: 'cleared' };

/** A game begins: the first stage entry plays the street the player starts on. */
export const STAGE_NOT_STARTED: StageCompletion = { kind: 'not-started' };

/** A street being played: it stays until its last opponent is gone. */
export const STAGE_HELD: StageCompletion = { kind: 'held' };

/** A street that is won and left: the next stage entry is the next street. */
export const STAGE_CLEARED: StageCompletion = { kind: 'cleared' };

/** The street's last opponent is gone: the clear delay starts. */
export function startClearing(): StageCompletion {
  return { kind: 'clearing', remaining: GameParameters.stage.clearDelayUpdates };
}

/** One update of the clear delay: it counts down to zero, and the update after that finishes the street. */
export function stepClearing(remaining: number): StageCompletion {
  return remaining > 0 ? { kind: 'clearing', remaining: remaining - 1 } : { kind: 'finished' };
}

/**
 * The player leaves the street, by a lost life or by the end of the count. The street is won from the
 * moment its last opponent is gone: a life lost during the clear delay replays nothing, the player goes
 * on to the next street (as in the original).
 */
export function afterLeavingStage(completion: StageCompletion): StageCompletion {
  switch (completion.kind) {
    case 'not-started':
    case 'held':
    case 'cleared':
      return completion;
    case 'clearing':
    case 'finished':
      return STAGE_CLEARED;
  }
}

/**
 * The streets the menu offers: streets 1 to 3 at first, then each street reached, but progress is
 * remembered only up to street 8, so streets beyond that never extend the menu. Provenance:
 * `furthestVariant` at the tag `dos-verification-v1` (`controller.ts` sets 3, `players.ts` raises it below 8).
 */
const REMEMBERED_STREETS = { offeredAtStart: 3, trackedBelow: 8 } as const;
/** The street a game starts on unless the menu says otherwise, and the one the demo plays. */
const FIRST_STREET = 1;
/** The stage counter shows two digits, so it wraps back to zero after 99. */
const STAGE_NUMBER_LIMIT = 100;

/** Both players' state, the stage counter and the turn, life and stage-completion rules. */
export interface PlayerState {
  lives: number;
  score: Score;
  /** The street being played (its `Street.id`). */
  streetId: number;
  /** Where the player is with that street: not started, played, being won, or won. */
  completion: StageCompletion;
  /**
   * Whether the street the player clears next pays for the seconds left: from the stage entry that
   * brought them to a new street, until the turn comes back to them after the other player's (a
   * street they come back to pays nothing, as in the original).
   */
  earnsTimeBonus: boolean;
  /** The restart point reached in the street: 0 is the opening, then one more per checkpoint. */
  checkpoint: number;
  /** Stages passed so far, shown on the panel as two digits. */
  stageNumber: number;
}
/** A session is either the original attract sequence or a player session. */
export type SessionMode =
  | {
      kind: 'attract';
    }
  | {
      kind: 'players';
      count: 1 | 2;
    };

/** A player as a new game, or the demo, finds them: the given fields kept, nothing scored, reached or started. */
function newPlayer(
  kept: Pick<PlayerState, 'lives' | 'streetId' | 'stageNumber'> = {
    lives: 0,
    streetId: FIRST_STREET,
    stageNumber: 0,
  },
): PlayerState {
  return {
    lives: kept.lives,
    score: 0,
    streetId: kept.streetId,
    completion: STAGE_NOT_STARTED,
    earnsTimeBonus: false,
    checkpoint: 0,
    stageNumber: kept.stageNumber,
  };
}

/** What the players need of the game: its streets. */
export interface PlayerSessionContext {
  readonly streets: readonly Street[];
}

export class PlayerSession {
  /** The two players' states; they stay where they are and the turn passes between them. */
  readonly players: readonly [PlayerState, PlayerState] = [newPlayer(), newPlayer()];

  /**
   * The player whose turn it is: player two when the ordinal says so, else player one (also before a
   * game starts, when the demo uses the first record). A player stays in their own record
   * for the whole game. The two records are interchangeable at a game's start: the
   * session setup (`startGame` and the title menu) sets every field of both
   * before anything reads one, and the stage number is read only by the stage card.
   */
  get active(): PlayerState {
    return this.players[this.activePlayerOrdinal === PlayerOrdinal.Second ? 1 : 0];
  }

  /** The other player. */
  get alternate(): PlayerState {
    return this.players[this.activePlayerOrdinal === PlayerOrdinal.Second ? 0 : 1];
  }

  /**
   * Whether the demo or a game of one or two players is on: the one form of the number of players (the
   * demo has none). The title menu keeps the player count it offers and puts it here when it opens.
   */
  mode: SessionMode = { kind: 'attract' };

  /** Whether the demo is on: no player has the controls. */
  get isDemo(): boolean {
    return this.mode.kind === 'attract';
  }

  /** Whether both players are in the game (not one player, and not the demo). */
  get isTwoPlayerGame(): boolean {
    return this.mode.kind === 'players' && this.mode.count === 2;
  }

  /** Whose turn it is on the panels: none before a game starts, and it stays where the last game left it. */
  activePlayerOrdinal: PlayerOrdinal = PlayerOrdinal.None;
  /** The stage clock; the HUD draws it. */
  readonly clock = new StageClock();
  furthestStreetId = 0;
  constructor(private readonly game: PlayerSessionContext) {}

  /**
   * A game, or the demo, begins: every rule of a new game is here. A game starts with player one's
   * turn and every player's lives full, the stage clock at zero. The demo plays the first street with
   * what the last game left: its turn, its lives and its clock. In both, scores and checkpoints start
   * over and neither player's street is started.
   */
  startGame(mode: SessionMode): void {
    this.mode = mode;

    for (const player of this.players) {
      const lives = mode.kind === 'attract' ? player.lives : GameParameters.player.startingLives;

      Object.assign(player, newPlayer({ ...player, lives }));
    }

    if (mode.kind === 'attract') {
      this.active.streetId = FIRST_STREET;
    } else {
      this.activePlayerOrdinal = PlayerOrdinal.First;
      this.clock.secondsRemaining = 0;
    }
  }

  /** A game of one or two players: the title menu offers this many, and a stage starts with them. */
  playGame(count: 1 | 2): void {
    this.mode = { kind: 'players', count };
  }

  switchPlayerState(): boolean {
    if (!this.isTwoPlayerGame || this.alternate.lives === 0) {
      return false;
    }

    this.activePlayerOrdinal = otherPlayerOrdinal(this.activePlayerOrdinal);
    this.active.earnsTimeBonus = false;

    return true;
  }

  /** A player's first stage entry of a game: they play the street they start on. */
  startFirstStreet(): void {
    this.active.completion = STAGE_HELD;
    this.active.earnsTimeBonus = true;
    this.rememberStreet(this.active.streetId);
  }

  /** The street being played: the one place that asks for it. */
  get street(): Street {
    return streetById(this.game.streets, this.active.streetId);
  }

  /** The player goes on from a cleared street to the next one. */
  advanceStageState(): void {
    this.active.earnsTimeBonus = true;
    this.active.stageNumber = (this.active.stageNumber + 1) % STAGE_NUMBER_LIMIT;
    const streetId = this.street.nextId;

    this.active.streetId = streetId;

    this.rememberStreet(streetId);
  }

  /** A new game offers the first streets in the menu before any has been reached. */
  offerOpeningStreets(): void {
    this.furthestStreetId = REMEMBERED_STREETS.offeredAtStart;
  }

  private rememberStreet(streetId: number): void {
    if (streetId < REMEMBERED_STREETS.trackedBelow && streetId >= this.furthestStreetId) {
      this.furthestStreetId = streetId;
    }
  }

  /**
   * The next game is played from `streetId`, which is also the stage number it starts with. Neither
   * player's street is started from here on, not only from `startGame`: the menu shows it.
   */
  selectStartingStage(streetId: number): void {
    for (const player of this.players) {
      player.streetId = streetId;
      player.stageNumber = streetId;
      player.completion = STAGE_NOT_STARTED;
    }
  }

  /** The active player died: one life less; whether none is left (the high-score table follows). */
  takeLife(): boolean {
    this.active.lives--;

    return this.active.lives === 0;
  }

  /** Whether the game is over: the player whose turn it is has no life left (after the hand-over). */
  get gameOver(): boolean {
    return this.active.lives === 0;
  }

  /** `player` leaves their street, by a lost life or because it is finished. */
  leaveStage(player: PlayerState = this.active): void {
    player.completion = afterLeavingStage(player.completion);
  }
}
