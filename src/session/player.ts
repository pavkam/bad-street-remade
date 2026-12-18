import { validateInteger, validateObject } from '../utils.js';
import type { Player } from './index.js';

/** The finished stage keeps running this long after its last opponent is gone. */
const CLEAR_DELAY_FRAMES = 25;

/** A score is six decimal places; it wraps past 999,999 and starts again from 0. */
export const SCORE_PLACES = 6;
const SCORE_LIMIT = 10 ** SCORE_PLACES;

/** Each turn keeps its own score, checkpoint and stage, even while the other player plays. */
export function player(start: Pick<Player, 'lives' | 'streetId' | 'stageNumber'>): Player {
  validateObject(start, 'start');
  validateInteger(start.lives, 'start.lives');
  validateInteger(start.streetId, 'start.streetId', 1);
  validateInteger(start.stageNumber, 'start.stageNumber');

  const record: Player = {
    lives: start.lives,
    score: 0,
    streetId: start.streetId,
    stageNumber: start.stageNumber,
    stage: 'not-started',
    clearDelayLeft: 0,
    earnsTimeBonus: false,
    checkpoint: 0,

    hold() {
      record.stage = 'held';
    },
    startClearing() {
      record.stage = 'clearing';
      record.clearDelayLeft = CLEAR_DELAY_FRAMES;
    },
    // The frame after the countdown reaches zero finishes the street.
    stepClearing() {
      if (record.clearDelayLeft > 0) {
        record.clearDelayLeft--;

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
