import assert from 'node:assert/strict';
import test from 'node:test';
import { recordedEntity } from './adapters/recorded/recorded-entity.mjs';
import { GameComponents } from '../dist/game/components.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';

// tools/compare-builds.mjs compares the entity records of two builds in the form the recordings hold,
// by key and by value (its rowOf takes every scalar of recordedEntity). The new build's renamed or
// merged fields reach the comparison only through that form, so a value that changes on the new side
// must change a key of it that the old build also has. Each case below changes one value of a live
// entity and names the recorded key that must differ; a field the form leaves out cannot be seen by
// the tool and is listed as such.

function liveEntity() {
  const game = new GameComponents(() => 0);

  game.entityAssets.resetEntityPool();
  game.entityAssets.initializeEntityFromDescriptor(1, SpawnPreset.Scalper);

  return game.entities.items[1];
}

const CASES = [
  ['seen.facing', (entity) => (entity.seen.facing = 1 - entity.seen.facing), 'geometryFacing'],
  ['seen.projectedX', (entity) => (entity.seen.projectedX += 2), 'projectedX'],
  ['seen.groundRow', (entity) => (entity.seen.groundRow += 1), 'initialYOrYCopy'],
  ['seen.height', (entity) => (entity.seen.height += 1), 'heightSnapshot'],
  ['motionSpeed (right)', (entity) => (entity.motion.speed = 512), 'motionRate'],
  ['motionSpeed (left)', (entity) => (entity.motion.speed = -512), 'movingLeft'],
  [
    'timeout.passed',
    (entity) => (entity.timeout.passed = !entity.timeout.passed),
    'timeoutTrigger',
  ],
  ['linked', (entity) => (entity.linkedState = 'selected'), 'linkedState'],
];

for (const [field, change, key] of CASES) {
  test(`compare-builds sees a changed ${field} as a difference of the recorded ${key}`, () => {
    const entity = liveEntity();
    const before = recordedEntity(entity);

    change(entity);
    const after = recordedEntity(entity);

    assert.notDeepEqual(after[key], before[key], `${field} did not change ${key}`);
    assert.notEqual(typeof after[key], 'object', 'the tool compares scalars of the record');
  });
}

test('compare-builds sees the pose a build last saw as a difference of the recorded geometry frame', () => {
  const entity = liveEntity();
  const before = recordedEntity(entity).geometryFrame;
  const other = entity.selectedPose === undefined ? undefined : entity.selectedPose;

  assert.ok(other !== undefined || before !== undefined);
  entity.seen.pose = entity.seen.pose === other ? undefined : other;
  assert.notEqual(recordedEntity(entity).geometryFrame, before);
});

test('a field the recorded form leaves out cannot be seen by compare-builds: hadEncounter', () => {
  const entity = liveEntity();

  assert.equal('hadEncounter' in recordedEntity(entity), false);
  assert.equal('linkCount' in recordedEntity(entity), false);
});
