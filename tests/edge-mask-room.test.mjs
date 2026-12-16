import assert from 'node:assert/strict';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import { ownerCell } from './pins/asset-allocation/owner-cells.mjs';

// The edge mask once read an owner record for each of eight cells of the sprite pool, written whenever an
// actor took a size or left (the record is rebuilt in the pin adapter, owner-cells.mjs, from those same
// calls). It now asks the street's room who fills each spot. Over every sequence of up to three spawns,
// leaves and swaps, the two say the same for every cell.
const CELL_SPOTS = [
  [0, 'prop'],
  [1, 'player'],
  [2, 'player'],
  [3, 'player'],
  [10, { top: 0 }],
  [11, { top: 0 }],
  [12, { top: 1 }],
  [13, { top: 1 }],
];
const SPAWNS = [
  SpawnPreset.MafiosoFromRight,
  SpawnPreset.BasketBaller,
  SpawnPreset.SpeechBubble,
  SpawnPreset.Motorcyclist,
  SpawnPreset.Bomb,
];
const SWAPS = ['wide', 'tall', 'ordinary'];

/** The operations possible in the game as it stands: [name, apply]. */
function operations(game) {
  const operationsNow = [];

  for (const preset of SPAWNS) {
    operationsNow.push([`spawn ${preset}`, () => spawn(game, preset)]);
  }

  for (const entity of game.entities.items.slice(1)) {
    if (entity.standing === undefined) {
      continue;
    }

    operationsNow.push([`leave ${String(entity.slot)}`, () => leave(game, entity)]);

    // A speech bubble never changes size (it would give way to its own request).
    for (const size of entity.standing.size === 'bubble' ? [] : SWAPS) {
      operationsNow.push([
        `swap ${String(entity.slot)} ${size}`,
        () => game.entityAssets.changeSize(entity, { size }),
      ]);
    }
  }

  return operationsNow;
}

function spawn(game, preset) {
  const entity = game.entities.items.slice(1).find((item) => item.standing === undefined);

  if (entity !== undefined) {
    game.entityAssets.initializeEntityFromDescriptor(entity, preset);
  }
}

function leave(game, entity) {
  game.entityAssets.leaveRoom(entity);
  entity.role = undefined;
}

function check(game, path) {
  for (const [cell, spot] of CELL_SPOTS) {
    assert.equal(
      game.entityAssets.room.holderOf(spot)?.slot,
      ownerCell(game, cell).owner,
      `cell ${String(cell)} after ${path.join(', ')}`,
    );
  }
}

test('the edge mask spots name the same actors as the owner records did, after any three changes', () => {
  const game = new GameComponents(() => 0);
  let sequences = 0;

  function explore(path, steps) {
    if (steps === 0) {
      return;
    }

    game.entityAssets.resetEntityPool();

    for (const name of path) {
      operations(game).find(([candidate]) => candidate === name)?.[1]();
    }

    for (const [name] of operations(game)) {
      game.entityAssets.resetEntityPool();

      for (const earlier of path) {
        operations(game).find(([candidate]) => candidate === earlier)?.[1]();
      }

      operations(game).find(([candidate]) => candidate === name)?.[1]();
      sequences++;
      check(game, [...path, name]);
      explore([...path, name], steps - 1);
    }
  }

  explore([], 3);
  assert.ok(sequences > 400, String(sequences));
});
