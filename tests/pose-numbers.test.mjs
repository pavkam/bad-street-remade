import { EntityKind } from '../dist/game/entities/kinds.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { ABSOLUTE_SELECTOR_OFFSET, absoluteSelector } from '../dist/game/actors/pose-selector.js';
import { actorPoses, firstSpriteImage, spritePoses } from '../dist/game/actors/sheets.js';
import {
  FIRST_ABSOLUTE_SELECTOR,
  numberOfPose,
  POSE_COUNT,
  poseOfNumber,
  poseOfSelector,
  selectorOfPose,
  UNINITIALIZED_NUMBER,
} from './adapters/pose-numbers.mjs';

test('every global image number round-trips through its pose, and 255 is no pose', () => {
  assert.equal(POSE_COUNT, spritePoses.length);

  for (let number = 0; number < POSE_COUNT; number++) {
    assert.equal(numberOfPose(poseOfNumber(number)), number);
  }

  assert.equal(poseOfNumber(UNINITIALIZED_NUMBER), undefined);
  assert.throws(() => poseOfNumber(POSE_COUNT), /No pose numbered/);
});

test('the order is the one the game builds: a sheet starts at its first sprite image', () => {
  for (const [kind, sheet] of Object.entries(actorPoses)) {
    const [first] = Object.keys(sheet.poses);

    assert.equal(numberOfPose({ kind: Number(kind), name: first }), firstSpriteImage(Number(kind)));
  }
});

test('every pose of a sheet round-trips through the selector an entity of that kind keeps', () => {
  for (const [kind, sheet] of Object.entries(actorPoses)) {
    for (const [name, local] of Object.entries(sheet.frames)) {
      assert.equal(selectorOfPose(Number(kind), { kind: Number(kind), name }), local);
      assert.deepEqual(poseOfSelector(Number(kind), local), { kind: Number(kind), name });
    }
  }
});

test('a drawing borrowed from another sheet round-trips through the absolute selectors', () => {
  assert.equal(
    FIRST_ABSOLUTE_SELECTOR - numberOfPose({ kind: EntityKind.Mafioso, name: 'CurledForward' }),
    ABSOLUTE_SELECTOR_OFFSET,
  );

  for (const [kind, sheet] of Object.entries(actorPoses)) {
    for (const name of Object.keys(sheet.poses)) {
      const pose = { kind: Number(kind), name };
      const selector = absoluteSelector(Number(kind), name);

      if (selector < FIRST_ABSOLUTE_SELECTOR) {
        continue;
      }

      assert.deepEqual(poseOfSelector(0, selector), pose);
      assert.equal(selectorOfPose(-1, pose), selector);
    }
  }
});
