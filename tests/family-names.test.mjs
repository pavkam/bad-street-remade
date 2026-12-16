import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { Impact } from '../dist/game/actors/action.js';
import { checkFamilies, FAMILIES } from '../dist/game/actors/families.js';
import {
  LURKER_KIND,
  LURKER_PRESET,
  makeLurker,
  PEBBLE_KIND,
  PEBBLE_PRESET,
  POUNCE_HIT,
  TUMBLE,
} from '../dist/examples/lurker/lurker.js';
import { readPictureFolder } from '../tools/picture-folder.mjs';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import { startCast } from './adapters/play-stage.mjs';

// Impact, ActorSignal and SpawnBehavior are plain strings in the types, so the game stops on a name
// that is neither shipped nor declared by a family (FamilyNames), with a message that names it.
const pictures = await readPictureFolder(
  fileURLToPath(new URL('../examples/lurker/pictures', import.meta.url)),
);
const lurkers = makeLurker(pictures);
const withNames = (names, hits = lurkers.hits) => ({ ...lurkers, names, hits });
const hitWith = (impact) => ({
  ...lurkers.hits,
  [POUNCE_HIT]: { ...lurkers.hits[POUNCE_HIT], impact },
});

test('a hit that asks for an impact nobody declares is refused naming the family and the name', () => {
  assert.throws(
    () => checkFamilies([...FAMILIES, { ...lurkers, hits: hitWith('knockdwn') }]),
    /Hit pounce of the family of lurker, pebble asks for the impact 'knockdwn', which is not an Impact and which no family declares in names.impacts/,
  );
  assert.doesNotThrow(() =>
    checkFamilies([
      ...FAMILIES,
      withNames({ behaviors: [TUMBLE], impacts: ['shove'] }, hitWith('shove')),
    ]),
  );
});

test('a family cannot declare a shipped name, or one another family declares', () => {
  assert.throws(
    () => checkFamilies([...FAMILIES, withNames({ impacts: [Impact.Low] })]),
    /family of lurker, pebble declares the impact 'low', which is already a shipped name/,
  );
  assert.throws(
    () =>
      checkFamilies([
        ...FAMILIES,
        withNames({ signals: ['wake'] }),
        { ...withNames({ signals: ['wake'] }), kinds: { other: lurkers.kinds[LURKER_KIND] } },
      ]),
    /declares the signal 'wake', which is already declared by another family/,
  );
});

function stage(family = lurkers) {
  return startCast({ families: [...FAMILIES, family], cast: [{ preset: LURKER_PRESET, x: 300 }] });
}

test('a fighter that is struck by an impact nobody knows stops, naming the kind and the name', () => {
  assert.throws(
    () => stage().blow(LURKER_KIND, 'nonsense'),
    /The lurker was given the impact 'nonsense', which is not a shipped one and which no family declares in names.impacts/,
  );
});

test('a signal nobody knows stops the same way', () => {
  assert.throws(
    () => stage().game.actors.get(1).broadcast('nonsense'),
    /The lurker was given the signal 'nonsense'/,
  );
});

test('a start nobody declares stops, and a declared start its class does not read stops too', () => {
  const start = (family, behavior) =>
    stage(family).game.entityAssets.initializeEntityFromDescriptor(2, PEBBLE_PRESET, behavior);

  assert.throws(
    () => start(lurkers, 'bogus'),
    /The pebble was given the behavior 'bogus', which is not a shipped one and which no family declares in names.behaviors/,
  );
  assert.throws(
    () => start(withNames({ behaviors: [TUMBLE, 'other'] }), 'other'),
    /The pebble has no start named 'other'/,
  );
  assert.doesNotThrow(() => start(lurkers, TUMBLE), 'the start the family declares and reads');
  assert.equal(PEBBLE_KIND, 'pebble');
});

test('every shipped class stops on a declared start it does not read, naming its kind', () => {
  const families = [...FAMILIES, { kinds: {}, spawns: {}, names: { behaviors: ['unread'] } }];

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
      () => game.entityAssets.initializeEntityFromDescriptor(2, preset, 'unread'),
      /has no start named 'unread'/,
      preset,
    );
  }
});
