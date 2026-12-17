import { GameComponents } from '../../../dist/components.js';
import { ORIGINAL_STREETS } from '../../../dist/streets/original-streets.js';
import { Street } from '../../../dist/streets/street.js';

// The pins of the stage clock set a street's checkpoint to 0 up to 7, beyond the restart points it
// has, and recorded what the original's penalty table gave: [0, 30, 40, 60] by the checkpoint's
// low two bits (tag dos-verification-v1, src/players.ts). The game now reads the
// penalty from the street's own restart point and rejects a checkpoint it does not list, so this
// adapter gives every street eight restart points with that table's values for the pins to drive.
const RECORDED_PENALTIES = [0, 30, 40, 60];
const RESTART_POINTS = 8;

/** The original streets with eight restart points each, the penalty of each as the recorded table. */
export function recordedRestartPointStreets() {
  return ORIGINAL_STREETS.map((street) => {
    const last = street.checkpoints[street.checkpoints.length - 1];

    return new Street({
      ...street,
      checkpoints: Array.from({ length: RESTART_POINTS }, (_, index) => ({
        ...(street.checkpoints[index] ?? last),
        timePenaltySeconds: RECORDED_PENALTIES[index % RECORDED_PENALTIES.length],
      })),
    });
  });
}

/** A game whose streets have the recorded penalties at checkpoints 0 to 7. */
export function gameWithRecordedPenalties(random) {
  return new GameComponents({ randomInteger: random, streets: recordedRestartPointStreets() });
}
