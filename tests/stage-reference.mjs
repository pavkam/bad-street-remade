import { isFrozenActors, nativeSpawnBehavior } from './actor-intent-fixture.mjs';
/** Test-only adapter for the frozen interpreter. No production module imports it. */
import { StageDirector } from '../.analysis/test-data-codecs/level-one-stage-reference.js';
import {
  STAGE_DIFFICULTY_STARTS,
  STAGE_SCRIPTS,
} from '../.analysis/test-data-codecs/stage-programs.js';

const gates = ['scrolling', 'encounter-paused'];

export function installReferenceStage(game) {
  if (!isFrozenActors(game)) {
    const allocate = game.entityAssets.initializeEntityFromDescriptor.bind(game.entityAssets);

    game.entityAssets.initializeEntityFromDescriptor = (slot, preset, command) =>
      allocate(slot, preset, nativeSpawnBehavior(preset, command));
  }

  const stage = new StageDirector(game);
  const encounter = {};

  Object.defineProperties(encounter, {
    scrollGate: {
      get: () => (stage.streamMarker === 255 ? 'background-held' : gates[stage.streamMarker]),
      set: (value) => {
        stage.streamMarker = value === 'background-held' ? 255 : gates.indexOf(value);
      },
    },
    finished: {
      get: () => stage.finished !== 0,
      set: (value) => {
        stage.finished = value ? 255 : 0;
      },
    },
  });
  stage.encounter = encounter;
  stage.reset = () => {
    stage.stageScriptCursor = null;
  };

  stage.advanceEncounters = stage.interpretStageSpawnBytecode.bind(stage);
  game.stage = stage;
  game.session.initializeStageSpawnStream = () => {
    const { variant, difficulty } = game.session.active;
    const stream = game.definitions.stages?.[variant]?.spawnStream ?? STAGE_SCRIPTS[variant];

    if (typeof stream === 'number') {
      throw new TypeError('Reference stage stream must be decoded before execution');
    }

    stage.stageScriptCursor = STAGE_DIFFICULTY_STARTS[variant][difficulty];
    stage.pendingDescriptor = stream?.kind === 'spawn' ? stream.descriptor : 255;
    stage.finished = 0;
    stage.blockingSpawn = 0;
    stage.spawnPosition = 0;

    return stage.stageScriptCursor;
  };

  return stage;
}
