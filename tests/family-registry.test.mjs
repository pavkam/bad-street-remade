import { ENTER_FROM_RIGHT } from '../dist/game/entities/entry.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { Impact } from '../dist/game/actors/action.js';
import { MafiosoActor } from '../dist/game/actors/mafioso/actor.js';
import {
  checkFamilies,
  claimIds,
  FAMILIES,
  nextHit,
  nextKind,
  nextPreset,
} from '../dist/game/actors/families.js';
import { GameComponents } from '../dist/game/components.js';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { ArtworkVariant } from '../dist/game/entities/artwork-rules.js';

const spawn = (kind) => ({ role: kind, health: 1, entry: ENTER_FROM_RIGHT });
const kindEntry = {
  actor: MafiosoActor,
  artwork: ArtworkVariant.LowerLeft,
  sheet: EntityKind.Mafioso,
};

test('the shipped families pass the registry check', () => {
  assert.doesNotThrow(() => checkFamilies(FAMILIES));
});

test('a family whose fighters leave by the standard exit needs the walk poses in its sheet', () => {
  const kind = nextKind(FAMILIES);
  // The mafioso's actor, on a sheet that declares no stance or walk poses.
  const bare = {
    kinds: { [kind]: { ...kindEntry, sheet: EntityKind.GorillaAttack } },
    spawns: { [nextPreset(FAMILIES)]: spawn(kind) },
  };

  assert.throws(
    () => checkFamilies([...FAMILIES, bare]),
    /leaves by the standard exit.*stance and walkSecond and walkThird poses/,
  );
});

test('a family that brings the next kind, preset and hit is accepted', () => {
  const kind = nextKind(FAMILIES);
  const extra = {
    kinds: { [kind]: kindEntry },
    spawns: { [nextPreset(FAMILIES)]: spawn(kind) },
    hits: {
      [nextHit(FAMILIES)]: { impact: Impact.Combination, height: -40, near: 0, far: 40, damage: 1 },
    },
  };

  assert.doesNotThrow(() => new GameComponents(() => 0, { families: [...FAMILIES, extra] }));
});

test('a spawn object shared by two presets is rejected, because a scenario finds the preset by it', () => {
  const kind = nextKind(FAMILIES);
  const shared = spawn(kind);
  const extra = {
    kinds: { [kind]: kindEntry },
    spawns: { [nextPreset(FAMILIES)]: shared, [nextPreset(FAMILIES) + 1]: shared },
  };

  assert.throws(
    () => checkFamilies([...FAMILIES, extra]),
    /One spawn object is registered as presets/,
  );
  assert.throws(() => new GameComponents(() => 0, { families: [...FAMILIES, extra] }), RangeError);
});

test('claimIds numbers a family by name after the families before it', () => {
  const first = claimIds(FAMILIES, { kinds: ['a', 'b'], presets: ['a', 'b'], hits: ['a'] });

  assert.deepEqual(first.kinds, { a: nextKind(FAMILIES), b: nextKind(FAMILIES) + 1 });
  assert.deepEqual(first.presets, { a: nextPreset(FAMILIES), b: nextPreset(FAMILIES) + 1 });
  assert.deepEqual(first.hits, { a: nextHit(FAMILIES) });

  const held = {
    kinds: { [first.kinds.a]: kindEntry, [first.kinds.b]: kindEntry },
    spawns: { [first.presets.a]: spawn(first.kinds.a), [first.presets.b]: spawn(first.kinds.b) },
    hits: {
      [first.hits.a]: { impact: Impact.Combination, height: -40, near: 0, far: 40, damage: 1 },
    },
  };
  const second = claimIds([...FAMILIES, held], { kinds: ['c'], presets: ['c'], hits: ['b'] });

  assert.equal(second.kinds.c, first.kinds.b + 1);
  assert.equal(second.presets.c, first.presets.b + 1);
  assert.equal(second.hits.b, first.hits.a + 1);
});

test('two families that claimed from the same base collide with an error, not silently', () => {
  const one = claimIds(FAMILIES, { kinds: ['x'], presets: ['x'] });
  const two = claimIds(FAMILIES, { kinds: ['y'], presets: ['y'] });
  const make = ({ kinds, presets }, name) => ({
    kinds: { [kinds[name]]: kindEntry },
    spawns: { [presets[name]]: spawn(kinds[name]) },
  });

  assert.throws(
    () => checkFamilies([...FAMILIES, make(one, 'x'), make(two, 'y')]),
    /registered by two families/,
  );
});

test('a gap in the kind numbers is rejected', () => {
  const kind = nextKind(FAMILIES) + 1;
  const extra = { kinds: { [kind]: kindEntry }, spawns: { [nextPreset(FAMILIES)]: spawn(kind) } };

  assert.throws(() => checkFamilies([...FAMILIES, extra]), /without a gap: kind \d+ is missing/);
});

test('a kind, a preset or a hit claimed by two families is rejected', () => {
  const kind = nextKind(FAMILIES);
  const own = { kinds: { [kind]: kindEntry }, spawns: { [nextPreset(FAMILIES)]: spawn(kind) } };

  assert.throws(
    () => checkFamilies([...FAMILIES, own, { kinds: { [kind]: kindEntry }, spawns: {} }]),
    /kind \d+ is registered by two families/,
  );
  assert.throws(
    () =>
      checkFamilies([
        ...FAMILIES,
        own,
        { kinds: {}, spawns: { [nextPreset(FAMILIES)]: spawn(kind) } },
      ]),
    /preset \d+ is registered by two families/,
  );
  assert.throws(
    () =>
      checkFamilies([
        ...FAMILIES,
        {
          ...own,
          hits: { 0: { impact: Impact.Combination, height: 0, near: 0, far: 2, damage: 1 } },
        },
      ]),
    /Hit 0 is registered by two families/,
  );
});
