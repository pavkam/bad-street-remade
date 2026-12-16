// The renderer's owner records as the fixtures recorded them, rebuilt from what the game does now: the
// tiles of artwork cells 0 to 3 and 10 to 13 (the glyph 255 edge mask) with the owner and saved owner that
// fed them. The game no longer holds owner records: the edge mask asks the street's room who fills each
// spot (src/game/rendering/scene/edge-mask.ts). The pins were recorded with the records, so this adapter
// plays them: importing it makes every game of the process keep a shadow of the records, written where
// the game once wrote them (a spawn, a change of size, a leave, a reset) and read where it once read them
// (the prepared picture), and lets a pin write an owner of its own.
import { EntityAssets } from '../../../dist/game/entities/assets.js';
import { SceneSetup } from '../../../dist/game/rendering/scene/setup.js';
import { artworkCellTile, EdgeMaskTiles } from '../../../dist/game/rendering/scene/edge-mask.js';
import { SIZE_MEASURES } from '../../../dist/game/entities/street-room.js';

// The fixtures were recorded when the renderer still held all 26 cells; the 18 others were read by
// nothing, so only these appear in them.
const EDGE_CELLS = [0, 1, 2, 3, 10, 11, 12, 13];

export const FULL_CELLS = 26;

// The recorded three-column rectangle covers cells 10 to 12 only.
const THREE_COLUMNS = 'recorded-three-columns';

/** The cells among EDGE_CELLS that a standing's picture covers: the prop's, the player's, the top row above its places. */
function coveredCells({ size, place }) {
  if (size === 'prop') {
    return [0];
  }

  if (size === 'player') {
    return [1, 2, 3];
  }

  const { topRow } = SIZE_MEASURES[size];
  const cells =
    topRow === 'both places'
      ? [10, 11, 12, 13]
      : topRow === 'its place'
        ? place === 0
          ? [10, 11]
          : [12, 13]
        : [];

  return size === THREE_COLUMNS ? cells.filter((cell) => cell !== 13) : cells;
}

const SHADOWS = new WeakMap();

/** The records of a game's edge mask: owner and saved owner of their own, the tile and the prop's holder the mask's. */
function shadowOf(edgeMask) {
  let records = SHADOWS.get(edgeMask);

  if (records === undefined) {
    records = EDGE_CELLS.map((cell, index) => ({
      owner: 0,
      saved: 0,
      get savedOwner() {
        return index === 0 ? edgeMask.propHolder : this.saved;
      },
      set savedOwner(value) {
        this.saved = value;

        if (index === 0) {
          edgeMask.propHolder = value;
        }
      },
      get tile() {
        return edgeMask.tiles[index];
      },
      set tile(value) {
        edgeMask.tiles[index] = value;
      },
    }));
    SHADOWS.set(edgeMask, records);
  }

  return records;
}

function assign(edgeMask, standing, owner) {
  for (const cell of coveredCells(standing)) {
    shadowOf(edgeMask)[EDGE_CELLS.indexOf(cell)].owner = owner;
  }
}

const initialize = EntityAssets.prototype.initializeEntityFromDescriptor;

EntityAssets.prototype.initializeEntityFromDescriptor = function (actor, ...rest) {
  const before = actor.standing;
  const result = initialize.call(this, actor, ...rest);

  if (before === undefined && actor.standing !== undefined) {
    assign(this.renderer.edgeMask, actor.standing, actor.slot);
  }

  return result;
};

const leave = EntityAssets.prototype.leaveRoom;

EntityAssets.prototype.leaveRoom = function (actor) {
  const { standing } = actor;

  leave.call(this, actor);
  assign(this.renderer.edgeMask, standing, undefined);
};

const change = EntityAssets.prototype.changeSize;

EntityAssets.prototype.changeSize = function (actor, request) {
  let left = false;
  const leaving = actor.standing;
  const wrapped = this.leaveRoom;

  // The new standing is taken even when the size is one that cannot stand (the call then throws), and a
  // standing the actor already held is taken again.
  this.leaveRoom = function (leaver) {
    left = true;

    return wrapped.call(this, leaver);
  };

  try {
    return change.call(this, actor, request);
  } finally {
    delete this.leaveRoom;

    if (left && actor.standing !== undefined && leaving !== undefined) {
      assign(this.renderer.edgeMask, actor.standing, actor.slot);
    }
  }
};

const reset = EntityAssets.prototype.resetEntityPool;

EntityAssets.prototype.resetEntityPool = function (...args) {
  forget(this.renderer.edgeMask);

  return reset.apply(this, args);
};

const clear = SceneSetup.prototype.clearActorAndArtworkOwners;

SceneSetup.prototype.clearActorAndArtworkOwners = function (...args) {
  forget(this.game.renderer.edgeMask);

  return clear.apply(this, args);
};

function forget(edgeMask) {
  for (const record of shadowOf(edgeMask)) {
    record.savedOwner = undefined;
    record.owner = undefined;
  }
}

// A prepared picture: each cell takes its owner as the saved one and, owned, its tile (the game asks the room
// instead; the pins' owners are their own).
EdgeMaskTiles.prototype.prepare = function () {
  for (const [index, record] of shadowOf(this).entries()) {
    record.savedOwner = record.owner;

    if (record.owner !== undefined) {
      record.tile = artworkCellTile(EDGE_CELLS[index]);
    }
  }
};

/** The record of an artwork cell, or undefined for a cell nothing reads. */
export function ownerCell(game, cell) {
  return shadowOf(game.renderer.edgeMask)[EDGE_CELLS.indexOf(cell)];
}

/** The eight records, in the order the renderer once held them: owner, saved owner (undefined for none) and tile. */
export function ownerRecords(game) {
  return shadowOf(game.renderer.edgeMask);
}

/** [owner, savedOwner, tile] of every record. */
export function edgeOwnerState(game) {
  // The original's byte for "no owner" is 255; the game holds undefined.
  const recorded = (owner) => owner ?? 255;

  return shadowOf(game.renderer.edgeMask).map(({ owner, savedOwner, tile }) => [
    recorded(owner),
    recorded(savedOwner),
    tile,
  ]);
}
