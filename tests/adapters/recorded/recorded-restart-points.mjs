import { GameComponents } from '../../../dist/game/components.js';
import { ORIGINAL_SCENARIOS } from '../../../dist/scenarios/original-streets.js';
import { StreetRegistry } from '../../../dist/game/streets/registry.js';

// The pins of the stage clock set a street's checkpoint to 0 up to 7, beyond the restart points it
// has, and recorded what the original's penalty table gave: [0, 30, 40, 60] by the checkpoint's
// low two bits (tag dos-verification-v1, src/game/session/players.ts). The game now reads the
// penalty from the street's own restart point and rejects a checkpoint it does not list, so this
// adapter gives every street eight restart points with that table's values for the pins to drive.
const RECORDED_PENALTIES = [0, 30, 40, 60];
const RESTART_POINTS = 8;

/** The original streets with eight restart points each, the penalty of each as the recorded table. */
export function recordedRestartPointStreets() {
  return new StreetRegistry(
    ORIGINAL_SCENARIOS.map((scenario) => {
      const { scenery } = scenario.definition;
      const last = scenery.checkpoints[scenery.checkpoints.length - 1];

      return {
        ...scenario,
        definition: {
          ...scenario.definition,
          scenery: {
            ...scenery,
            checkpoints: Array.from({ length: RESTART_POINTS }, (_, index) => ({
              ...(scenery.checkpoints[index] ?? last),
              timePenaltySeconds: RECORDED_PENALTIES[index % RECORDED_PENALTIES.length],
            })),
          },
        },
      };
    }),
  );
}

/** A game whose streets have the recorded penalties at checkpoints 0 to 7. */
export function gameWithRecordedPenalties(random) {
  return new GameComponents(random, { streets: recordedRestartPointStreets() });
}
