// The recordings held the first artwork cell's owner as renderer state: its x as a byte and a flag for
// the second page of the world, and the anchor row one band above its row. The game reads them from
// the owner (the holder of the prop's place) when it draws; importing this adapter makes every picture's
// preparation note them on the renderer again (`firstBandWorldX` 0 when the owner is not free to act, and
// `firstBandY` kept from the last time it was), as it once did.
// First, so that its owners are in place when this adapter reads them.
import '../../pins/asset-allocation/owner-cells.mjs';
import { SceneFrames } from '../../../dist/game/rendering/scene/frame.js';
import { SceneRenderer } from '../../../dist/game/rendering/scene/renderer.js';
import { PROP_ANCHOR_ABOVE_OWNER } from '../../../dist/game/world/playfield.js';

const BYTE = 0xff;

/** The byte and the flag of the recordings for the renderer's first band x. */
export function recordedFirstBand(worldX = 0) {
  return { firstBandX: worldX & BYTE, firstBandPastPage: worldX >= 256 };
}

// Before the first picture is prepared both were zero.
SceneRenderer.prototype.firstBandWorldX = 0;
SceneRenderer.prototype.firstBandY = 0;

const prepareEntitiesForRendering = SceneFrames.prototype.prepareEntitiesForRendering;

SceneFrames.prototype.prepareEntitiesForRendering = function prepareAndNoteFirstBand() {
  prepareEntitiesForRendering.call(this);

  const { renderer, entities } = this.game;
  const owner = renderer.propHolder;

  if (owner !== undefined && entities.items[owner].actionLockTicks === 0) {
    renderer.firstBandY = (entities.items[owner].seen.height - PROP_ANCHOR_ABOVE_OWNER) & BYTE;
    renderer.firstBandWorldX = entities.items[owner].x;
  } else {
    renderer.firstBandWorldX = 0;
  }
};
