import { ArtworkVariant } from '../../../dist/game/entities/artwork-rules.js';
import { EntityAssets } from '../../../dist/game/entities/assets.js';
import { EntityPool } from '../../../dist/game/entities/pool.js';
import { EntityGeometry } from '../../../dist/game/entities/geometry.js';

// The original kept a height frame for every entity: three frames for each two rows the entity's row
// lies at or above its ground row (at most 41 rows), else 0. The game keeps the player's only (it is
// the one value anything reads: 12 on the floor line, else 0), so the recorded value of any other
// actor is computed here: when the original wrote it (each call of updateFloorStanding) and
// cleared where the original cleared it (a new actor, a swapped artwork, a pool reset).
// Importing this module installs the tracking for every game of the process.
// The height frame the original kept for the player standing on the floor line.
const PLAYER_FLOOR_FRAME = 12;
const FRAMES_PER_STEP = 3;
const MAX_STEP = 41;
const HEIGHT_FRAMES = new WeakMap();

const update = EntityGeometry.prototype.updateFloorStanding;

EntityGeometry.prototype.updateFloorStanding = function (slot) {
  update.call(this, slot);
  const actor = this.entities.slot(slot);
  const variant = actor.artwork;

  if (variant === undefined || variant === ArtworkVariant.Player) {
    HEIGHT_FRAMES.delete(actor);

    return;
  }

  const baseline =
    variant.hangsAbove === undefined ? undefined : this.entities.groundRowOf(variant);

  HEIGHT_FRAMES.set(
    actor,
    baseline !== undefined && baseline >= actor.y
      ? (Math.min(baseline - actor.y, MAX_STEP) >>> 1) * FRAMES_PER_STEP
      : 0,
  );
};

for (const name of ['initializeEntityFromDescriptor', 'replaceEntityAssetVariant']) {
  const original = EntityAssets.prototype[name];

  EntityAssets.prototype[name] = function (slot, ...rest) {
    const actor = this.entities.slot(slot);
    const before = HEIGHT_FRAMES.get(actor);

    HEIGHT_FRAMES.delete(actor);
    const result = original.call(this, slot, ...rest);

    // A refused request leaves the record as it was, and so its height frame.
    if (result === false || result?.initialized === false) {
      if (before !== undefined) {
        HEIGHT_FRAMES.set(actor, before);
      }
    }

    return result;
  };
}

const resetSession = EntityPool.prototype.resetForNewSession;

EntityPool.prototype.resetForNewSession = function (...args) {
  for (const actor of this.items) {
    HEIGHT_FRAMES.delete(actor);
  }

  return resetSession.apply(this, args);
};

const reset = EntityAssets.prototype.resetEntityPool;

EntityAssets.prototype.resetEntityPool = function (...args) {
  for (const actor of this.entities.items) {
    HEIGHT_FRAMES.delete(actor);
  }

  return reset.apply(this, args);
};

/** The height frame the original held for this actor: the game's own for the player, the tracked one else. */
export function recordedHeightFrame(actor) {
  // A record the game's own value describes (the player's, or one that no update has touched) has no
  // tracked entry; a released record keeps the value it had.
  return HEIGHT_FRAMES.get(actor) ?? (actor.onFloorLine ? PLAYER_FLOOR_FRAME : 0);
}

/** Give an actor a recorded height frame (a pin that starts from an arbitrary state). */
export function setRecordedHeightFrame(actor, value) {
  // Only the player can stand on the floor line; the original's other actors held a frame the game no
  // longer keeps, which the tracked value stands for.
  actor.onFloorLine = value !== 0 && actor.artwork === ArtworkVariant.Player;
  HEIGHT_FRAMES.set(actor, value);
}
