// The renderer's owner records as the fixtures recorded them: for artwork cells 0 to 3 and 10 to 13 (the
// original's glyph 255 edge mask, which was never visible) the owner, the saved owner and the tile shown.
// The game keeps none of it (a prop is drawn at its own place). The pins were recorded with all of them, so
// this adapter plays them: importing it makes every game of the process keep a shadow of the records,
// written where the game once wrote them (a spawn, a change of size, a leave, a reset) and read where it
// once read them (the update before a picture), and lets a pin write an owner of its own.
import { ActorSpawner } from '../../../dist/game/actors/spawner.js';
import { GameComponents } from '../../../dist/game/components.js';
import { SlotMotion } from '../../../dist/game/playfield/motion.js';
import { SIZE_MEASURES } from '../../../dist/game/playfield/actor-size.js';

// The fixtures were recorded when the renderer still held all 26 cells; the 18 others were read by
// nothing, so only these appear in them.
const EDGE_CELLS = [0, 1, 2, 3, 10, 11, 12, 13];
// The tile each of them shows, from the original's table (tiles run down the columns of a cell grid).
const CELL_TILES = [0, 1, 4, 7, 10, 14, 18, 22];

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

/** The records of a game, by its entities. */
function shadowOf(slots) {
  let records = SHADOWS.get(slots);

  if (records === undefined) {
    records = EDGE_CELLS.map(() => ({ owner: 0, savedOwner: 0, tile: 0 }));
    SHADOWS.set(slots, records);
  }

  return records;
}

function assign(slots, standing, owner) {
  for (const cell of coveredCells(standing)) {
    shadowOf(slots)[EDGE_CELLS.indexOf(cell)].owner = owner;
  }
}

const initialize = ActorSpawner.prototype.spawn;

ActorSpawner.prototype.spawn = function (actor, ...rest) {
  const before = actor.standing;
  const result = initialize.call(this, actor, ...rest);

  if (before === undefined && actor.standing !== undefined) {
    assign(this.slots, actor.standing, actor.index);
  }

  return result;
};

const leave = ActorSpawner.prototype.leaveRoom;

ActorSpawner.prototype.leaveRoom = function (actor) {
  const { standing } = actor;

  leave.call(this, actor);
  assign(this.slots, standing, undefined);
};

const change = ActorSpawner.prototype.changeSize;

ActorSpawner.prototype.changeSize = function (actor, request) {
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
      assign(this.slots, actor.standing, actor.index);
    }
  }
};

const reset = ActorSpawner.prototype.clearSlots;

ActorSpawner.prototype.clearSlots = function (...args) {
  forget(this.slots);

  return reset.apply(this, args);
};

const begin = GameComponents.prototype.beginScreen;

GameComponents.prototype.beginScreen = function (...args) {
  forget(this.slots);

  return begin.apply(this, args);
};

function forget(slots) {
  for (const record of shadowOf(slots)) {
    record.savedOwner = undefined;
    record.owner = undefined;
  }
}

// A prepared picture whose actors moved: each cell takes its owner as the saved one and, owned, its tile
// (the pins' owners are their own).
const prepare = SlotMotion.prototype.update;

SlotMotion.prototype.update = function () {
  const { slots } = this;
  const moved = slots.actorsMovedSincePicture;

  prepare.call(this);

  if (moved) {
    for (const [index, record] of shadowOf(slots).entries()) {
      record.savedOwner = record.owner;

      if (record.owner !== undefined) {
        record.tile = CELL_TILES[index];
      }
    }
  }
};

/** The record of an artwork cell, or undefined for a cell nothing reads. */
export function ownerCell(game, cell) {
  return shadowOf(game.slots)[EDGE_CELLS.indexOf(cell)];
}

/** The eight records, in the order the renderer once held them: owner, saved owner (undefined for none) and tile. */
export function ownerRecords(game) {
  return shadowOf(game.slots);
}

/** [owner, savedOwner, tile] of every record. */
export function edgeOwnerState(game) {
  // The original's byte for "no owner" is 255; the game holds undefined.
  const recorded = (owner) => owner ?? 255;

  return shadowOf(game.slots).map(({ owner, savedOwner, tile }) => [
    recorded(owner),
    recorded(savedOwner),
    tile,
  ]);
}
