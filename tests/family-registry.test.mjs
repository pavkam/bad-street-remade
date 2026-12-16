import { ENTER_FROM_RIGHT } from '../dist/game/entities/entry.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { Impact } from '../dist/game/actors/action.js';
import { MafiosoActor } from '../dist/game/actors/mafioso/actor.js';
import { FAMILIES } from '../dist/game/actors/families.js';
import { checkFamilies } from '../dist/game/actors/family-checks.js';
import { GameComponents } from '../dist/game/components.js';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { ActorSize } from '../dist/game/entities/street-room.js';

const spawn = (kind) => ({ role: kind, health: 1, entry: ENTER_FROM_RIGHT });
const kindEntry = {
  actor: MafiosoActor,
  size: ActorSize.Ordinary,
  sheet: EntityKind.Mafioso,
};

test('the shipped families pass the registry check', () => {
  assert.doesNotThrow(() => checkFamilies(FAMILIES));
});

test('a family whose fighters answer with the shared reactions needs their poses in its sheet', () => {
  const kind = 'extra';
  // The mafioso's actor, on a sheet that declares no stance or walk poses.
  const bare = {
    kinds: { [kind]: { ...kindEntry, sheet: EntityKind.GorillaAttack } },
    spawns: { extra: spawn(kind) },
  };

  assert.throws(
    () => checkFamilies([...FAMILIES, bare]),
    /is a fighter.*stance, walkSecond, walkThird, recoil, grounded, reel poses/,
  );
});

test('a family that brings the next kind, preset and hit is accepted', () => {
  const kind = 'extra';
  const extra = {
    kinds: { [kind]: kindEntry },
    spawns: { extra: spawn(kind) },
    hits: {
      spark: { impact: Impact.Combination, height: 40, near: 0, far: 40, damage: 1 },
    },
  };

  assert.doesNotThrow(
    () => new GameComponents({ randomInteger: () => 0, families: [...FAMILIES, extra] }),
  );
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
  assert.throws(
    () => new GameComponents({ randomInteger: () => 0, families: [...FAMILIES, extra] }),
    RangeError,
  );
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
          hits: {
            knockdown: { impact: Impact.Combination, height: 0, near: 0, far: 2, damage: 1 },
          },
        },
      ]),
    /Hit knockdown is registered by two families/,
  );
});

test('a hit that costs no health states no damage, and a reach off the grid is refused', () => {
  const kind = 'extra';
  const family = (hit) => ({
    kinds: { [kind]: kindEntry },
    spawns: { extra: spawn(kind) },
    hits: { spark: hit },
  });

  assert.doesNotThrow(
    () =>
      new GameComponents(() => 0, {
        families: [...FAMILIES, family({ impact: Impact.Low, height: 40, near: 0, far: 40 })],
      }),
  );
  assert.throws(
    () =>
      checkFamilies([...FAMILIES, family({ impact: Impact.Low, height: 40, near: 0, far: 41 })]),
    /the far of its reach is 41.*write an even distance/,
  );
  assert.throws(
    () =>
      checkFamilies([...FAMILIES, family({ impact: Impact.Low, height: 40, near: -5, far: 40 })]),
    /the near of its reach is -5/,
  );
});
