import { legacySpawnCommand } from './actor-intent-fixture.mjs';
import { actorStateImage } from './actor-native-state.mjs';
import { GameComponents } from '../dist/game/components.js';
import { STAGE_DIFFICULTY_STARTS } from '../.analysis/test-data-codecs/stage-programs.js';
import { installReferenceStage } from './stage-reference.mjs';

export function scheduleFixture(variant, checkpoint, reference, scenario) {
  const game = new GameComponents(undefined, () => 0);

  if (reference) {
    installReferenceStage(game);
  }

  const image = {
    get bytes() {
      return actorStateImage(game);
    },
  };

  game.entityAssets.resetEntityPool();
  game.session.initializeEntityHeightLanes();
  game.session.active.variant = variant;
  game.session.active.difficulty = checkpoint;

  if (reference) {
    game.stage.stageScriptCursor = STAGE_DIFFICULTY_STARTS[variant][checkpoint];
    game.stage.pendingDescriptor = 0;
    game.stage.finished = 0;
    game.stage.blockingSpawn = 0;
    game.stage.spawnPosition = 0;
  } else {
    game.session.initializeStageSpawnStream();
  }

  const trace = [];
  let tick = 0;
  let allocations = 0;
  const capacity = game.entities.checkSpawnCapacityAndFindSlot.bind(game.entities);
  const allocate = game.entityAssets.initializeEntityFromDescriptor.bind(game.entityAssets);

  game.entities.checkSpawnCapacityAndFindSlot = () => {
    const available = capacity();
    // Force short stalls even in waves whose asset mix never fills the shared pool.
    const result =
      scenario === 'backpressure' && tick % 37 < 3
        ? { available: false, occupiedAssets: available.occupiedAssets }
        : available;

    trace.push({ kind: 'capacity', tick, ...result });

    return result;
  };

  game.entityAssets.initializeEntityFromDescriptor = (slot, preset, command) => {
    allocations++;
    let result;

    // Both outcomes are meaningful: accepted can be true without creating an actor.
    if (scenario === 'allocation-results' && allocations % 7 <= 1) {
      result = { entity: slot, initialized: false, accepted: allocations % 2 === 0 };
    } else {
      result = allocate(slot, preset, command);
    }

    trace.push({
      kind: 'allocation',
      tick,
      slot,
      preset,
      command: legacySpawnCommand(preset, command),
      ...result,
    });

    return result;
  };

  function removeOpponents() {
    for (let slot = 0; slot < game.entities.items.length; slot++) {
      const actor = game.entities.items[slot];

      if (slot === game.entities.playerEntitySlot || actor.role === 255) {
        continue;
      }

      game.entityAssets.releaseEntityAssetStorage(slot);
      actor.role = 255;
      actor.assetVariant = 255;
    }
  }

  return {
    game,
    image,
    trace,
    advance(frame) {
      tick = frame;
      game.background.worldColumn =
        Math.min(250, Math.floor(frame / 3)) + (scenario === 'wrapped-world' ? 256 : 0);

      if (frame % (scenario === 'backpressure' ? 37 : 11) === 0) {
        removeOpponents();
      }

      return game.stage.advanceEncounters();
    },
  };
}
