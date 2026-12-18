import { ENTER_FROM_RIGHT } from '../dist/streets/entry.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { hit } from '../dist/units/hit.js';
import { Impact } from '../dist/units/impact.js';
import { UNIT_CLASSES } from './adapters/shipped.mjs';
import { FAMILIES } from '../dist/units/families.js';
import { checkFamilies } from '../dist/units/family-checks.js';
import { game as createGame } from '../dist/game/game.js';
import { UnitKind } from '../dist/units/kinds.js';
import { UnitSize } from '../dist/units/unit-size.js';

const spawn = (kind) => ({ role: kind, health: 1, entry: ENTER_FROM_RIGHT });
const kindEntry = {
  unit: UNIT_CLASSES[UnitKind.Mafioso],
  size: UnitSize.Ordinary,
  sheet: UnitKind.Mafioso,
};

test('the shipped families pass the registry check', () => {
  assert.doesNotThrow(() => checkFamilies(FAMILIES));
});

test('a family whose fighters answer with the shared reactions needs their poses in its sheet', () => {
  const kind = 'extra';
  // The mafioso's actor, on a sheet that declares no stance or walk poses.
  const bare = {
    kinds: { [kind]: { ...kindEntry, sheet: UnitKind.GorillaAttack } },
    spawns: { extra: spawn(kind) },
  };

  assert.throws(
    () => checkFamilies([...FAMILIES, bare]),
    /is a fighter.*stance, walkSecond, walkThird, recoil, grounded, reel poses/,
  );
});

test('a family that brings the next kind and preset is accepted', () => {
  const kind = 'extra';
  const extra = {
    kinds: { [kind]: kindEntry },
    spawns: { extra: spawn(kind) },
  };

  assert.doesNotThrow(() => createGame({ randomInteger: () => 0, families: [...FAMILIES, extra] }));
});

test('two families that bring the same kind name collide with an error, not silently', () => {
  const make = (preset) => ({
    kinds: { charger: kindEntry },
    spawns: { [preset]: spawn('charger') },
  });

  assert.throws(
    () => checkFamilies([...FAMILIES, make('one'), make('two')]),
    /registered by two families/,
  );
});

test('a kind or a preset claimed by two families is rejected', () => {
  const kind = 'extra';
  const own = { kinds: { [kind]: kindEntry }, spawns: { extra: spawn(kind) } };

  assert.throws(
    () => checkFamilies([...FAMILIES, own, { kinds: { [kind]: kindEntry }, spawns: {} }]),
    /Kind extra is registered by two families/,
  );
  assert.throws(
    () => checkFamilies([...FAMILIES, own, { kinds: {}, spawns: { extra: spawn(kind) } }]),
    /Spawn extra is registered by two families/,
  );
});

test('a hit that costs no health states no damage, and a reach off the grid is refused', () => {
  assert.equal(hit(Impact.Low, { height: 40, near: 0, far: 40 }).damage, 0);
  assert.throws(
    () => hit(Impact.Low, { height: 40, near: 0, far: 41 }),
    /the reach of a hit is 41.*write an even distance/,
  );
  assert.throws(
    () => hit(Impact.Low, { height: 40, near: -5, far: 40 }),
    /The near of the reach of a hit is -5/,
  );
});
