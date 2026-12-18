import { ok, validateArray, validateInteger, validateObject } from '../utils.js';
import { player } from './player.js';

/** The buttons a person or the demo player can hold. */
export type Button = 'up' | 'down' | 'left' | 'right' | 'attack';

/** The two players. Each has a panel at their side of the screen. */
export type PlayerName = 'first' | 'second';

/**
 * Where a player is with their street. A new session has `not-started` it; it is played (`held`) until
 * the last opponent is gone, then the clear delay counts down (`clearing`, with `clearDelayLeft`), and
 * when the count runs out the street is `finished`. Leaving a street that is clearing or finished leaves
 * it `cleared`: the player's next stage entry goes on to the next street.
 */
export type Stage = 'not-started' | 'held' | 'clearing' | 'finished' | 'cleared';

/** One player's score, lives and progress. Leaving during the clear delay still wins the street. */
export interface Player {
  lives: number;
  score: number;
  streetId: number;
  /** The stage counter wraps independently of the street sequence. */
  stageNumber: number;
  stage: Stage;
  /** Frames left while the stage is clearing. */
  clearDelayLeft: number;
  /** Returning to this player after a handover forfeits the time bonus. */
  earnsTimeBonus: boolean;
  /** Zero at the opening, then one more per checkpoint. */
  checkpoint: number;
  /** Keep playing the current street. */
  hold(): void;
  startClearing(): void;
  /** True on the frame after the clear delay expires. */
  stepClearing(): boolean;
  leaveStage(): void;
  /** The six-digit score wraps after 999,999. */
  addPoints(points: number): void;
}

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

/** Choose one or two players, or supply a button reader for a demo. */
export type SessionOptions = {
  readonly rules: SessionRules;
  /** The street every player starts on, which is also the stage number they start with. */
  readonly streetId: number;
  /** A player earned a life. */
  readonly onExtraLife: () => void;
} & ({ readonly players: 1 | 2 } | { readonly demo: () => ReadonlySet<Button> });

/** One playthrough owns both player records and the stage clock. The game supplies input and audio. */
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
  /** The demo supplies its own controls and runs for a fixed number of polls. */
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

// A second on the stage clock is one frame shorter than the 18 Hz game clock.
const FRAMES_PER_CLOCK_SECOND = 17;
const TIME_BONUS_ROUNDS = 10;
const MAX_TENS = 90;
const STAGE_NUMBER_LIMIT = 100;
// The demo starts with the idle menu's 160 polls. A table left up after expiry restarts the count.
const DEMO_POLLS = 160;
const REPEAT_POLLS = 255;

/** Start a fresh playthrough. Only the demo's gesture reader survives across playthroughs. */
export function session(options: SessionOptions): Session {
  validateObject(options, 'options');
  const { rules, streetId, onExtraLife } = options;

  validateRules(rules);
  validateInteger(streetId, 'streetId', 1);

  if (typeof onExtraLife !== 'function') {
    throw new TypeError('onExtraLife must be a function');
  }

  const isDemo = 'demo' in options;

  if (isDemo) {
    if (typeof options.demo !== 'function' || 'players' in options) {
      throw new TypeError('A demo needs a button reader and no players');
    }
  } else {
    validateInteger(options.players, 'players', 1, 2);
  }

  const start = {
    streetId,
    stageNumber: isDemo ? 0 : streetId,
    lives: isDemo ? 0 : rules.startingLives,
  };
  const players: [Player, Player] = [player(start), player(start)];
  const current = {
    players,
    turn: isDemo ? undefined : ('first' as PlayerName),
    isDemo,
    isTwoPlayerGame: !isDemo && options.players === 2,
    secondsRemaining: 0,
    framesToNextSecond: 0,
    pollsLeft: isDemo ? DEMO_POLLS : 0,

    get active(): Player {
      return players[current.turn === 'second' ? 1 : 0];
    },
    get alternate(): Player {
      return players[current.turn === 'second' ? 0 : 1];
    },
    get gameOver(): boolean {
      return current.active.lives === 0;
    },

    startClock(seconds: number): void {
      validateInteger(seconds, 'seconds');
      current.secondsRemaining = seconds;
    },
    passClockFrame(): void {
      current.framesToNextSecond = Math.max(0, current.framesToNextSecond - 1);
    },
    updateClock(): boolean {
      if (current.framesToNextSecond !== 0) {
        return false;
      }

      current.framesToNextSecond = FRAMES_PER_CLOCK_SECOND;

      if (current.secondsRemaining === 0) {
        return true;
      }

      current.secondsRemaining--;

      return false;
    },

    startFirstStreet(): void {
      current.active.hold();
      current.active.earnsTimeBonus = true;
    },
    moveOnTo(nextStreetId: number): void {
      validateInteger(nextStreetId, 'nextStreetId', 1);
      const { active } = current;

      active.earnsTimeBonus = true;
      active.stageNumber = (active.stageNumber + 1) % STAGE_NUMBER_LIMIT;
      active.streetId = nextStreetId;
    },
    takeLife(): boolean {
      const { active } = current;

      ok(active.lives > 0, 'Cannot take a life from an eliminated player');
      active.lives--;

      return active.lives === 0;
    },
    passTurn(): boolean {
      if (!current.isTwoPlayerGame || current.alternate.lives === 0) {
        return false;
      }

      current.turn = current.turn === 'first' ? 'second' : 'first';
      current.active.earnsTimeBonus = false;

      return true;
    },

    award(points: number): boolean {
      const { active } = current;

      active.addPoints(points);

      if (
        active.lives >= rules.maxLives ||
        !rules.extraLifeBands.some(
          ({ first, last }) => active.score >= first && active.score <= last,
        )
      ) {
        return false;
      }

      active.lives++;
      onExtraLife();

      return true;
    },

    // Pay each decimal place separately. Earning a life resets the rounds to the new life count.
    // A life from the ones also adds extraLifePoints to the tens for either player (score-places.test.mjs).
    awardTimeBonus(seconds: number): boolean {
      validateInteger(seconds, 'seconds');
      const ones = seconds % 10;
      const tens = (seconds % 100) - ones;
      const hundreds = seconds - tens - ones;
      let earnedLife = false;
      let roundsLeft = TIME_BONUS_ROUNDS;

      while (roundsLeft > 0) {
        const byOnes = current.award(ones);
        const byTens = current.award(tens + (byOnes ? rules.extraLifePoints : 0));
        const byHundreds = current.award(hundreds);

        if (byOnes || byTens || byHundreds) {
          earnedLife = true;
          roundsLeft = current.active.lives;
        }

        roundsLeft--;
      }

      return earnedLife;
    },

    readButtons: isDemo ? options.demo : () => undefined,
    timeIsUp(): boolean {
      if (!isDemo) {
        return false;
      }

      if (current.pollsLeft === 0) {
        current.pollsLeft = REPEAT_POLLS;

        return false;
      }

      current.pollsLeft--;

      return current.pollsLeft === 0;
    },
  };

  return current;
}

function validateRules(rules: SessionRules): void {
  validateObject(rules, 'rules');
  validateInteger(rules.maxLives, 'rules.maxLives', 1);
  validateInteger(rules.startingLives, 'rules.startingLives', 1, rules.maxLives);
  validateInteger(
    rules.extraLifePoints,
    'rules.extraLifePoints',
    0,
    Number.MAX_SAFE_INTEGER - MAX_TENS,
  );
  validateArray(rules.extraLifeBands, 'rules.extraLifeBands');

  for (const band of rules.extraLifeBands) {
    validateObject(band, 'band');
    validateInteger(band.first, 'band.first');
    validateInteger(band.last, 'band.last', band.first);
  }
}
