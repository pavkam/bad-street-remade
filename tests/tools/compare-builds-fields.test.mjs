import assert from 'node:assert/strict';
import test from 'node:test';
import { unitRow } from '../adapters/unit-record.mjs';
import { game as createGame } from '../../dist/game/game.js';

// tools/gates/compare-builds.mjs compares two builds' units row by row (its rowOf takes every scalar of
// unitRow). Each case below changes one value of a live unit and names the key of the row that must
// differ, so a field the row leaves out cannot hide a difference.

function liveUnit() {
  const game = createGame({ randomInteger: () => 0 });

  game.playfield.spawner.clearSlots();
  game.playfield.spawner.spawn(game.slots.at(1), game.cast.spawns['scalper']);

  return game.slots.items[1];
}

const CASES = [
  ['seen.facing', (unit) => (unit.seen.facing = 1 - unit.seen.facing), 'seen.facing'],
  ['seen.projectedX', (unit) => (unit.seen.projectedX += 2), 'seen.projectedX'],
  ['seen.groundRow', (unit) => (unit.seen.groundRow += 1), 'seen.groundRow'],
  ['seen.height', (unit) => (unit.seen.height += 1), 'seen.height'],
  ['motion.speed', (unit) => (unit.motion.speed = 512), 'motion.speed'],
  ['timeout.passed', (unit) => (unit.timeout.passed = !unit.timeout.passed), 'timeout.passed'],
  ['holdState', (unit) => (unit.holdState = 'selected'), 'holdState'],
];

for (const [field, change, key] of CASES) {
  test(`compare-builds sees a changed ${field} in the row's ${key}`, () => {
    const unit = liveUnit();
    const before = unitRow(unit);

    change(unit);
    const after = unitRow(unit);

    assert.notDeepEqual(after[key], before[key], `${field} did not change ${key}`);
    assert.notEqual(typeof after[key], 'object', 'the tool compares scalars of the row');
  });
}

test('compare-builds sees the pose a unit last saw in its row', () => {
  const unit = liveUnit();
  const before = unitRow(unit)['seen.pose'];
  const other = unit.selectedPose;

  assert.ok(other !== undefined || before !== undefined);
  unit.seen.pose = unit.seen.pose === other ? undefined : other;
  assert.notEqual(unitRow(unit)['seen.pose'], before);
});
