import { PlayerOrdinal } from '../../session/player-ordinal.js';

/** The bonus counter grows to this many counts and no further. */
const MAXIMUM_PROGRESS = 27;
/** Every interaction with a granny adds this many counts. */
const INTERACTION_COUNTS = 3;
/** Throwing a purse spends this many counts. */
const PURSE_COST = 2;
/** The chance of throwing a purse grows one step for this many counts (a shift by two). */
const CHANCE_STEP_SHIFT = 2;

/** One player's progress towards a granny's purse. */
export interface PurseCount {
  /** How much the player has interacted with grannies, less what thrown purses spent. */
  progress: number;
  /** What the progress was when the granny last looked, to tell whether it has grown since. */
  lastSeen: number;
}

/**
 * How close each player is to a granny throwing a purse. The original keeps these two counters in
 * the player's record, so each player has their own and they change hands with the turn; they are
 * the grannies' state, so they live here. Whoever's turn it is, is the player the actors see.
 */
export class PurseBonus {
  private readonly counts: [PurseCount, PurseCount] = [
    { progress: 0, lastSeen: 0 },
    { progress: 0, lastSeen: 0 },
  ];

  constructor(private readonly turn: () => PlayerOrdinal) {}

  /** The counts of one player; before a game starts (the demo) they are the first player's. */
  of(ordinal: PlayerOrdinal): PurseCount {
    return this.counts[ordinal === PlayerOrdinal.Second ? 1 : 0];
  }

  /** The counts of the player whose turn it is. */
  get current(): PurseCount {
    return this.of(this.turn());
  }

  /** A new session starts every player from nothing. */
  reset(): void {
    for (const count of this.counts) {
      count.progress = 0;
      count.lastSeen = 0;
    }
  }

  /** An interaction with a granny: the counter grows, capped at the maximum so it fits a byte. */
  grow(): void {
    const count = this.current;

    count.progress = Math.min(count.progress + INTERACTION_COUNTS, MAXIMUM_PROGRESS);
  }

  /** Throwing the purse spends counts, down to zero. */
  spend(): void {
    const count = this.current;

    count.progress = Math.max(0, count.progress - PURSE_COST);
  }

  /** The chance of throwing the purse grows with the counter, one step per four counts. */
  get chanceSteps(): number {
    return this.current.progress >>> CHANCE_STEP_SHIFT;
  }

  /** Remembers the progress and says whether it grew since the last look. */
  noteGrowth(): boolean {
    const count = this.current;
    const previous = count.lastSeen;

    count.lastSeen = count.progress;

    return previous < count.progress;
  }
}
