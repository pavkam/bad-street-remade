import assert from 'node:assert/strict';
import { RECORDED_INTERACTIONS } from './adapters/recorded/hit-numbers.mjs';
import { impactNumber } from './adapters/recorded/event-numbers.mjs';
import { RECORDED_KINDS } from './adapters/recorded/kind-numbers.mjs';
import { variantNumber } from './adapters/recorded/recorded-variants.mjs';
import test from 'node:test';
import { actorFixture } from './adapters/actor-native-fixture.mjs';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import { FAMILIES } from '../dist/game/actors/families.js';
import { rolesOf } from '../dist/game/actors/family-tables.js';
import { purseThrowChancePercent } from '../dist/game/actors/granny/moves.js';

// Oracle copied from the verified original tables before they were reorganised. Entries are the raw
// bytes the game reads: [height, near, far, impact], a signed byte stored as 0..255 (so 246 is -10).
const INTERACTIONS = [
  [228, 24, 44, 7],
  [225, 25, 45, 12],
  [225, 25, 45, 13],
  [225, 25, 45, 14],
  [225, 25, 45, 15],
  [221, 15, 50, 16],
  [228, 24, 44, 17],
  [243, 15, 40, 18],
  [228, 23, 43, 19],
  [232, 23, 43, 20],
  [225, 25, 45, 21],
  [229, 16, 30, 22],
  [241, 13, 33, 23],
  [225, 25, 45, 24],
  [236, 246, 15, 15],
  [240, 246, 15, 15],
  [213, 15, 30, 15],
  [240, 0, 12, 15],
  [240, 5, 20, 15],
  [241, 5, 20, 14],
  [240, 0, 16, 15],
  [240, 0, 16, 15],
  [241, 0, 16, 15],
  [243, 7, 20, 15],
  [241, 0, 17, 15],
  [241, 0, 16, 15],
  [246, 0, 16, 13],
  [236, 12, 25, 12],
  [240, 30, 58, 7],
];

// The game holds a reach as signed world units; the original held it as a byte of pixels.
const recordedByte = (units) => (units / 2) & 255;

// Artwork variant per entity kind, in EntityKind order.
const ROLES = [8, 4, 0, 9, 4, 4, 4, 4, 9, 9, 9, 9, 4, 2, 7, 4, 9, 9, 4, 9];

// Damage a hit does to the player, by hit definition.
const DAMAGE = [
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 1, 2, 2, 2, 2, 1, 4, 3, 3, 2, 0, 0, 0,
];

// The granny's reward thresholds by bonus counter / 4.
const REWARD_THRESHOLDS = [
  201, 150, 120, 100, 60, 10, 1, 111, 246, 92, 238, 92, 98, 198, 76, 93, 107, 117, 143, 0, 0, 0,
  245, 92, 107,
];

test('hit definitions keep their original bytes', () => {
  assert.deepEqual(
    RECORDED_INTERACTIONS.map(({ height, near, far, action }) => [
      recordedByte(height),
      recordedByte(near),
      recordedByte(far),
      impactNumber(action),
    ]),
    INTERACTIONS,
  );
});

test('entity roles keep their artwork variant', () => {
  assert.deepEqual(
    RECORDED_KINDS.map((kind) => variantNumber(rolesOf(FAMILIES)[kind].artwork)),
    ROLES,
  );
});

test('hit damage matches the original table', () => {
  assert.deepEqual(
    RECORDED_INTERACTIONS.map(({ damage }) => damage),
    DAMAGE,
  );
});

// The original's table said "throw when the draw (0 to 199) reaches this"; the game says it as a chance.
// For every step and every one of the 200 draws the two agree, and each decision asks for one draw.
test('granny reward chances decide every draw as the original table does', () => {
  REWARD_THRESHOLDS.forEach((threshold, step) => {
    const percent = purseThrowChancePercent(step);

    for (let draw = 0; draw < 200; draw++) {
      const requests = [];
      const { game } = actorFixture(SpawnPreset.GrannyFromRight, (count) => {
        requests.push(count);

        return draw;
      });
      const actor = game.actors.create(1);

      assert.equal(actor.chance(percent), draw >= threshold, `step ${step}, draw ${draw}`);
      assert.deepEqual(requests, [200]);
    }
  });
});
