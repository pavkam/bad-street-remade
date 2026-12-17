import { SIZE_MEASURES } from '../../../dist/units/actor-size.js';
import { ActorSpawner } from '../../../dist/streets/playfield/spawner.js';
import { Geometry } from '../../../dist/units/geometry.js';
import { Slots } from '../../../dist/streets/playfield/slots.js';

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

/** The slots each record was last taken from: a pin gives some of them ground rows of its own. */
const SLOTS_OF = new WeakMap();
const takeSlot = Slots.prototype.at;

Slots.prototype.at = function (index) {
  const slot = takeSlot.call(this, index);

  SLOTS_OF.set(slot, this);

  return slot;
};

const update = Geometry.prototype.updateFloorStanding;

Geometry.prototype.updateFloorStanding = function (actor) {
  update.call(this, actor);
  const standing = actor.standing;

  if (standing === undefined || standing.size === 'player') {
    HEIGHT_FRAMES.delete(actor);

    return;
  }

  const baseline =
    SIZE_MEASURES[standing.size].hangsAbove === undefined
      ? undefined
      : SLOTS_OF.get(actor).groundRowOf(standing);

  HEIGHT_FRAMES.set(
    actor,
    baseline !== undefined && baseline >= actor.y
      ? (Math.min(baseline - actor.y, MAX_STEP) >>> 1) * FRAMES_PER_STEP
      : 0,
  );
};

for (const name of ['spawn', 'changeSize']) {
  const original = ActorSpawner.prototype[name];

  ActorSpawner.prototype[name] = function (actor, ...rest) {
    const before = HEIGHT_FRAMES.get(actor);

    HEIGHT_FRAMES.delete(actor);
    const result = original.call(this, actor, ...rest);

    // A refused request leaves the record as it was, and so its height frame.
    if (result === false || result === 'dropped' || result === 'retry') {
      if (before !== undefined) {
        HEIGHT_FRAMES.set(actor, before);
      }
    }

    return result;
  };
}

const reset = ActorSpawner.prototype.clearSlots;

ActorSpawner.prototype.clearSlots = function (...args) {
  for (const actor of this.slots.items) {
    HEIGHT_FRAMES.delete(actor);
  }

  return reset.apply(this, args);
};

/** The height frame the original held for this actor: the game's own for the player, the tracked one else. */
export function recordedHeightFrame(actor) {
  // A record the game's own value describes (the player's, or one that no update has touched) has no
  // tracked entry; a released record keeps the value it had.
  return HEIGHT_FRAMES.get(actor) ?? (actor.onFloorRow ? PLAYER_FLOOR_FRAME : 0);
}

/** Give an actor a recorded height frame (a pin that starts from an arbitrary state). */
export function setRecordedHeightFrame(actor, value) {
  // Only the player can stand on the floor line; the original's other actors held a frame the game no
  // longer keeps, which the tracked value stands for.
  actor.onFloorRow = value !== 0 && actor.standing?.size === 'player';
  HEIGHT_FRAMES.set(actor, value);
}
