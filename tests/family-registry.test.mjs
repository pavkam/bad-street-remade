import { ENTER_FROM_RIGHT } from '../dist/game/entities/entry.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { Impact } from '../dist/game/actors/action.js';
import { MafiosoActor } from '../dist/game/actors/mafioso/actor.js';
import { checkFamilies, claimIds, FAMILIES, nextHit } from '../dist/game/actors/families.js';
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
  const kind = 'extra';
  // The mafioso's actor, on a sheet that declares no stance or walk poses.
  const bare = {
    kinds: { [kind]: { ...kindEntry, sheet: EntityKind.GorillaAttack } },
    spawns: { extra: spawn(kind) },
  };

  assert.throws(
    () => checkFamilies([...FAMILIES, bare]),
    /leaves by the standard exit.*stance and walkSecond and walkThird poses/,
  );
});

test('a family that brings the next kind, preset and hit is accepted', () => {
  const kind = 'extra';
  const extra = {
    kinds: { [kind]: kindEntry },
    spawns: { extra: spawn(kind) },
    hits: {
      [nextHit(FAMILIES)]: { impact: Impact.Combination, height: -40, near: 0, far: 40, damage: 1 },
    },
  };

  assert.doesNotThrow(() => new GameComponents(() => 0, { families: [...FAMILIES, extra] }));
});

test('a spawn object shared by two presets is rejected, because a scenario finds the preset by it', () => {
  const kind = 'extra';
  const shared = spawn(kind);
  const extra = {
    kinds: { [kind]: kindEntry },
    spawns: { first: shared, second: shared },
  };

  assert.throws(
    () => checkFamilies([...FAMILIES, extra]),
    /One spawn object is registered as presets/,
  );
  assert.throws(() => new GameComponents(() => 0, { families: [...FAMILIES, extra] }), RangeError);
});

test('claimIds numbers the hits of a family by name after the families before it', () => {
  const first = claimIds(FAMILIES, { hits: ['a'] });

  assert.deepEqual(first.hits, { a: nextHit(FAMILIES) });

  const held = {
    kinds: { held: kindEntry },
    spawns: { held: spawn('held') },
    hits: {
      [first.hits.a]: { impact: Impact.Combination, height: -40, near: 0, far: 40, damage: 1 },
    },
  };
  const second = claimIds([...FAMILIES, held], { hits: ['b'] });

  assert.equal(second.hits.b, first.hits.a + 1);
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

test('a kind, a preset or a hit claimed by two families is rejected', () => {
  const kind = 'extra';
  const own = { kinds: { [kind]: kindEntry }, spawns: { extra: spawn(kind) } };

  assert.throws(
    () => checkFamilies([...FAMILIES, own, { kinds: { [kind]: kindEntry }, spawns: {} }]),
    /kind extra is registered by two families/,
  );
  assert.throws(
    () => checkFamilies([...FAMILIES, own, { kinds: {}, spawns: { extra: spawn(kind) } }]),
    /preset extra is registered by two families/,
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
