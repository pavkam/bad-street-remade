import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { UnitKind } from '../dist/units/kinds.js';
import { unitSpawns } from './adapters/shipped.mjs';
import { spriteFiles } from '../dist/units/families.js';
import { shippedArtwork } from '../tools/build/shipped-artwork.mjs';

/** The class that plays a kind, where it is not the kind's own name: both scalpers are played by one. */
const CLASS_OF = { InvisibleScalper: 'Scalper', Player: 'PlayerUnit' };

test('every kind is played by its own class', () => {
  const game = createGame();

  for (const [name, kind] of Object.entries(UnitKind)) {
    game.units.release(1);
    game.slots.items[1].role = kind;
    assert.equal(game.units.create(1).constructor.name, CLASS_OF[name] ?? name, name);
  }
});

test('every spawn enters as its spawn says: its role, health, place and facing', () => {
  for (const [name, spawn] of Object.entries(unitSpawns)) {
    const game = createGame();

    game.playfield.spawner.clearSlots();
    assert.equal(game.playfield.spawner.spawn(game.slots.at(0), game.cast.spawns[name]), 'spawned');
    const unit = game.slots.items[0];

    assert.equal(unit.role, spawn.role, name);
    assert.equal(unit.health, spawn.health, name);

    if (spawn.entry !== undefined) {
      assert.equal(unit.x, spawn.entry.x, name);
      assert.equal(unit.facing, spawn.entry.facing, name);
    }
  }
});

test('the artwork build accepts a shared picture and rejects missing and dangling pose images', async () => {
  await shippedArtwork('.', spriteFiles);
  await assert.rejects(shippedArtwork('.', spriteFiles.slice(1)), /No pose names this picture/);
  const unknown = [...spriteFiles];

  unknown[0] = 'player/missing-pose';
  await assert.rejects(shippedArtwork('.', unknown), /No pose names this picture/);
});
