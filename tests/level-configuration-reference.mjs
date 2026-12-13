import { StageConfigurationReference } from '../.analysis/test-data-codecs/level-configuration-reference.js';
import { STAGES } from '../.analysis/test-data-codecs/data-stages.js';

// The archived extraction also holds numeric script pointers. The removed production
// table contained configuration only; keep those pointers out of the frozen scheduler.
const configurations = STAGES.map(
  ({
    nextVariant,
    timeTens,
    timeOnes,
    backgroundColor,
    foregroundColorA,
    foregroundColorB,
    backdrop,
  }) => ({
    nextVariant,
    timeTens,
    timeOnes,
    backgroundColor,
    foregroundColorA,
    foregroundColorB,
    backdrop,
  }),
);

/** The old table and its readers are installed only on the comparison side. */
export function installReferenceLevelConfiguration(game) {
  const session = game.components.session;

  game.components.definitions = { ...game.components.definitions, stages: configurations };
  game.runSessionLoop = StageConfigurationReference.prototype.runSessionLoop.bind(game);
  session.advanceStageState = StageConfigurationReference.prototype.advanceStageState.bind(session);
  session.initializeStageTimerDigits =
    StageConfigurationReference.prototype.initializeStageTimerDigits.bind(session);
}
