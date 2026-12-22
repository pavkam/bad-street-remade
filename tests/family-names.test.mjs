import assert from 'node:assert/strict';
import test from 'node:test';
import { unitSpawns } from './adapters/shipped.mjs';
import { FAMILIES } from '../dist/units/families.js';
import { TUMBLE } from '../dist/examples/lurker/pebble.js';
import { lurker, LURKER_PRESET, PEBBLE_KIND } from './adapters/lurker-family.mjs';

const PEBBLE_PRESET = PEBBLE_KIND;

import { startCast } from './adapters/play-stage.mjs';

// Impact, UnitSignal and SpawnBehavior are literal unions in the types (a family adds its names by
// declaration merging), so a misspelt name does not compile; what is left to test is a start the class
// does not read.
function stage(family = lurker) {
  return startCast({ families: [...FAMILIES, family], cast: [{ preset: LURKER_PRESET, x: 300 }] });
}

test('a declared start its class does not read stops', () => {
  const start = (family, behavior) => {
    const { game } = stage(family);

    return game.playfield.spawn(game.cast.spawns[PEBBLE_PRESET], behavior);
  };

  assert.throws(() => start(lurker, 'other'), /The pebble has no start named 'other'/);
  assert.doesNotThrow(() => start(lurker, TUMBLE), 'the start the family declares and reads');
  assert.equal(PEBBLE_KIND, 'pebble');
});

test('every shipped class stops on a declared start it does not read, naming its kind', () => {
  const families = [...FAMILIES, { kinds: {}, spawns: {} }];

  // The thrown objects and the player's own record take no start: they never read the one they are given.
  const ignoring = [
    'player',
    'granny-purse',
    'flying-heart',
    'invisible-projectile',
    'bomb',
    'brick-phone',
    'pimp-hat',
    'stiletto',
  ];

  for (const preset of Object.keys(unitSpawns).filter((name) => !ignoring.includes(name))) {
    const { game } = startCast({ families, cast: [] });

    assert.throws(
      () => game.playfield.spawn(game.cast.spawns[preset], 'unread'),
      /has no start named 'unread'/,
      preset,
    );
  }
});
