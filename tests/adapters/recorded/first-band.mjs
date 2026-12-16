// The recordings held the first artwork cell's owner as renderer state: its x as a byte and a flag for
// the second page of the world, and the anchor row one band above its row. The game draws a prop at its own
// place; importing this adapter makes every game of the process note the owner's again before each picture
// (`worldX` 0 when the owner is not free to act, and `y` kept from the last time it was).
import { EntityMotion } from '../../../dist/game/entities/motion.js';
// Its wrapper of the update must run before this one's: it names the owner.
import { ownerRecords } from '../../pins/asset-allocation/owner-cells.mjs';

const BYTE = 0xff;

/** How far above its owner's row the recorded anchor lay. */
export const PROP_ANCHOR_ABOVE_OWNER = 42;
const bands = new WeakMap();

/** The first band of a game: zero before its first picture. */
export function firstBandOf({ entities }) {
  let band = bands.get(entities);

  if (band === undefined) {
    band = { worldX: 0, y: 0 };
    bands.set(entities, band);
  }

  return band;
}

/** The byte and the flag of the recordings for the first band's x. */
export function recordedFirstBand(worldX = 0) {
  return { firstBandX: worldX & BYTE, firstBandPastPage: worldX >= 256 };
}

const update = EntityMotion.prototype.update;

EntityMotion.prototype.update = function updateAndNoteFirstBand() {
  update.call(this);

  const { entities } = this;
  const band = firstBandOf(this);
  const owner = ownerRecords(this)[0].savedOwner;

  if (owner !== undefined && entities.items[owner].actionLockTicks === 0) {
    band.y = (entities.items[owner].seen.height - PROP_ANCHOR_ABOVE_OWNER) & BYTE;
    band.worldX = entities.items[owner].x;
  } else {
    band.worldX = 0;
  }
};
