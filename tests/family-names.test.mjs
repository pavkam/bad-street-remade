import assert from 'node:assert/strict';
import test from 'node:test';
import { FAMILIES } from '../dist/game/actors/families.js';
import { TUMBLE } from '../dist/examples/lurker/lurker.js';
import { LURKER_PRESET, lurkers, PEBBLE_KIND } from './adapters/lurker-family.mjs';

const PEBBLE_PRESET = PEBBLE_KIND;

import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import { startCast } from './adapters/play-stage.mjs';

// Impact, ActorSignal and SpawnBehavior are literal unions in the types (a family adds its names by
// declaration merging), so a misspelt name does not compile; what is left to test is a start the class
// does not read.
function stage(family = lurkers) {
  return startCast({ families: [...FAMILIES, family], cast: [{ preset: LURKER_PRESET, x: 300 }] });
}

test('a declared start its class does not read stops', () => {
  const start = (family, behavior) => {
    const { game } = stage(family);

    return game.entityAssets.initializeEntityFromDescriptor(
      game.entities.slot(2),
      PEBBLE_PRESET,
      behavior,
    );
  };

  assert.throws(() => start(lurkers, 'other'), /The pebble has no start named 'other'/);
  assert.doesNotThrow(() => start(lurkers, TUMBLE), 'the start the family declares and reads');
  assert.equal(PEBBLE_KIND, 'pebble');
});

test('every shipped class stops on a declared start it does not read, naming its kind', () => {
  const families = [...FAMILIES, { kinds: {}, spawns: {} }];

  // The thrown objects and the player's own record take no start: they never read the one they are given.
  const ignoring = [
    SpawnPreset.Player,
    SpawnPreset.GrannyPurse,
    SpawnPreset.FlyingHeart,
    SpawnPreset.InvisibleProjectile,
    SpawnPreset.Bomb,
  ];

  for (const preset of Object.values(SpawnPreset).filter((name) => !ignoring.includes(name))) {
    const { game } = startCast({ families, cast: [] });

    assert.throws(
      () =>
        game.entityAssets.initializeEntityFromDescriptor(game.entities.slot(2), preset, 'unread'),
      /has no start named 'unread'/,
      preset,
    );
  }
});
