import assert from 'node:assert/strict';
import test from 'node:test';
import { Impact } from '../dist/game/actors/action.js';
import { MafiosoActor } from '../dist/game/actors/mafioso/actor.js';
import {
  checkFamilies,
  FAMILIES,
  nextHit,
  nextKind,
  nextPreset,
} from '../dist/game/actors/families.js';
import { GameComponents } from '../dist/game/components.js';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { ArtworkVariant } from '../dist/game/entities/artwork-rules.js';
import { Facing } from '../dist/game/entities/motion-rules.js';

const spawn = (kind) => ({ role: kind, health: 1, entry: { sceneX: 380, facing: Facing.Left } });
const kindEntry = {
  actor: MafiosoActor,
  artwork: ArtworkVariant.LowerLeft,
  sheet: EntityKind.Mafioso,
};

test('the shipped families pass the registry check', () => {
  assert.doesNotThrow(() => checkFamilies(FAMILIES));
});

test('a family that brings the next kind, preset and hit is accepted', () => {
  const kind = nextKind(FAMILIES);
  const extra = {
    kinds: { [kind]: kindEntry },
    spawns: { [nextPreset(FAMILIES)]: spawn(kind) },
    hits: {
      [nextHit(FAMILIES)]: { impact: Impact.Combination, height: -20, near: 0, far: 20, damage: 1 },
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
          hits: { 0: { impact: Impact.Combination, height: 0, near: 0, far: 1, damage: 1 } },
        },
      ]),
    /Hit 0 is registered by two families/,
  );
});
