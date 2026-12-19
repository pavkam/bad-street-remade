import type { Button, Player, PlayerName, Session, SessionOptions, SessionRules } from './index.js';
import {
  ok,
  type RandomInteger,
  requiredAt,
  sharedValues,
  validateArray,
  validateInteger,
  validateNumber,
  validateObject,
} from '../utils.js';

// The original stage clock runs slightly faster than real time.
const STAGE_SECOND_MS = 944;
const TIME_BONUS_ROUNDS = 10;
const MAX_TENS = 90;
const STAGE_NUMBER_LIMIT = 100;
// A score table left up after demo expiry starts a longer countdown.
const DEMO_MS = 8889;
const REPEAT_MS = 14167;

/** Keep fractional elapsed time between updates. Durations are authored to the nearest millisecond. */
function timeLeft(remaining: number, milliseconds: number): number {
  validateNumber(milliseconds, 'milliseconds');

  if (milliseconds < 0) {
    throw new RangeError('milliseconds must be non-negative');
  }

  const left = remaining - milliseconds;

  return Math.round(left) > 0 ? left : 0;
}

/** Start a fresh playthrough. Only the demo's gesture reader survives across playthroughs. */
export function session(options: SessionOptions): Session {
  validateObject(options, 'options');
  const { rules, streetIndex, onExtraLife } = options;

  validateRules(rules);
  validateInteger(streetIndex, 'streetIndex');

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
    streetIndex,
    stageNumber: isDemo ? 0 : streetIndex + 1,
    lives: isDemo ? 0 : rules.startingLives,
  };
  const players: [Player, Player] = [player(start), player(start)];
  const current = {
    players,
    turn: isDemo ? undefined : ('first' as PlayerName),
    isDemo,
    isTwoPlayerGame: !isDemo && options.players === 2,
    secondsRemaining: 0,
    millisecondsToNextSecond: 0,
    demoMillisecondsLeft: isDemo ? DEMO_MS : 0,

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
    advanceClock(milliseconds: number): void {
      current.millisecondsToNextSecond = timeLeft(current.millisecondsToNextSecond, milliseconds);
    },
    updateClock(): boolean {
      if (current.millisecondsToNextSecond !== 0) {
        return false;
      }

      current.millisecondsToNextSecond = STAGE_SECOND_MS;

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
    moveOnTo(nextStreetIndex: number): void {
      validateInteger(nextStreetIndex, 'nextStreetIndex');
      const { active } = current;

      active.earnsTimeBonus = true;
      active.stageNumber = (active.stageNumber + 1) % STAGE_NUMBER_LIMIT;
      active.streetIndex = nextStreetIndex;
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
    advanceDemo(milliseconds: number): boolean {
      const remaining = timeLeft(current.demoMillisecondsLeft, milliseconds);

      if (!isDemo) {
        return false;
      }

      if (current.demoMillisecondsLeft === 0) {
        current.demoMillisecondsLeft = REPEAT_MS;

        return false;
      }

      current.demoMillisecondsLeft = remaining;

      return remaining === 0;
    },
  };

  return current;
}

/** The game keeps this reader across demos so an interrupted gesture resumes on the next poll. */
export function demoButtons(randomInteger: RandomInteger): () => ReadonlySet<Button> {
  if (typeof randomInteger !== 'function') {
    throw new TypeError('randomInteger must be a function');
  }

  let gesture: (typeof DRAWS)[number] | undefined;
  let pollsLeft = 0;

  return () => {
    if (!gesture || pollsLeft === 0) {
      gesture = requiredAt(DRAWS, randomInteger(DRAWS.length));
      pollsLeft = gesture.polls;
    }

    pollsLeft--;

    return gesture.buttons;
  };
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

/** The finished stage keeps running this long after its last opponent is gone. */
const CLEAR_DELAY_MS = 1389;

const SCORE_LIMIT = 1_000_000;

/** Each player keeps their score and progress while the other plays. */
function player({
  streetIndex,
  stageNumber,
  lives,
}: Pick<Player, 'streetIndex' | 'stageNumber' | 'lives'>): Player {
  const record: Player = {
    unitProgress: sharedValues(),
    lives,
    score: 0,
    streetIndex,
    stageNumber,
    stage: 'not-started',
    clearMillisecondsLeft: 0,
    earnsTimeBonus: false,
    checkpoint: 0,

    hold() {
      record.stage = 'held';
    },
    startClearing() {
      record.stage = 'clearing';
      record.clearMillisecondsLeft = CLEAR_DELAY_MS;
    },
    // The next turn after the countdown reaches zero finishes the street.
    advanceClearing(milliseconds) {
      const remaining = timeLeft(record.clearMillisecondsLeft, milliseconds);

      if (record.clearMillisecondsLeft > 0) {
        record.clearMillisecondsLeft = remaining;

        return false;
      }

      record.stage = 'finished';

      return true;
    },
    leaveStage() {
      if (record.stage === 'clearing' || record.stage === 'finished') {
        record.stage = 'cleared';
      }
    },
    addPoints(points) {
      validateInteger(points, 'points');
      record.score = (record.score + (points % SCORE_LIMIT)) % SCORE_LIMIT;
    },
  };

  return record;
}

const buttons = (...held: Button[]): ReadonlySet<Button> => new Set(held);

// Each weight occupies consecutive draws in this order. The enemies share this random source.
// Durations count player action polls, which can be several frames apart.
const GESTURES = [
  { buttons: buttons('right'), polls: 7, weight: 3 },
  { buttons: buttons('left'), polls: 6, weight: 1 },
  { buttons: buttons('up'), polls: 1, weight: 1 },
  { buttons: buttons('up', 'right'), polls: 1, weight: 1 },
  { buttons: buttons('down'), polls: 6, weight: 1 },
  { buttons: buttons('up', 'attack'), polls: 1, weight: 4 },
  { buttons: buttons('right', 'attack'), polls: 1, weight: 2 },
  { buttons: buttons('left', 'attack'), polls: 1, weight: 3 },
];
const DRAWS = GESTURES.flatMap((gesture) => Array.from({ length: gesture.weight }, () => gesture));
