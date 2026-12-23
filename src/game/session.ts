import type { Player, Session, SessionOptions, SessionRules } from './index.js';
import {
  ok,
  sharedValues,
  validateArray,
  validateInteger,
  validateMethods,
  validateNumber,
  validateObject,
} from '../utils.js';

// The stage clock runs slightly faster than real time.
const STAGE_SECOND_MS = 944;
const TIME_BONUS_ROUNDS = 10;
const MAX_TENS = 90;
const STAGE_NUMBER_LIMIT = 100;
// A score table left up after demo expiry starts a longer countdown.
const DEMO_MS = 25_000;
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

/** Start a fresh playthrough. */
export function session(options: SessionOptions): Session {
  validateObject(options, 'options');
  const { rules, streetIndex, onExtraLife, stageNumber = streetIndex + 1 } = options;

  validateRules(rules);
  validateInteger(streetIndex, 'streetIndex');
  validateInteger(stageNumber, 'stageNumber', 1);

  if (typeof onExtraLife !== 'function') {
    throw new TypeError('onExtraLife must be a function');
  }

  const isDemo = 'demo' in options;

  if (isDemo) {
    validateMethods(options.demo, 'demo', 'look', 'answered');
  }

  const current = {
    active: player({
      streetIndex,
      stageNumber,
      lives: isDemo ? 0 : rules.startingLives,
    }),
    isDemo,
    secondsRemaining: 0,
    millisecondsToNextSecond: 0,
    demoMillisecondsLeft: isDemo ? DEMO_MS : 0,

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
    },
    moveOnTo(nextStreetIndex: number): void {
      validateInteger(nextStreetIndex, 'nextStreetIndex');
      const { active } = current;

      active.stageNumber = (active.stageNumber + 1) % STAGE_NUMBER_LIMIT;
      active.streetIndex = nextStreetIndex;
      active.checkpoint = 0;
    },
    takeLife(): boolean {
      const { active } = current;

      ok(active.lives > 0, 'Cannot take a life from an eliminated player');
      active.lives--;

      return active.lives === 0;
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
    // A life from the ones also adds extraLifePoints to the tens (time-bonus.test.mjs).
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

    demo: options.demo,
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

/** The six-digit score starts again from here. */
export const SCORE_LIMIT = 1_000_000;

/** The score, lives and progress of one playthrough. */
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
