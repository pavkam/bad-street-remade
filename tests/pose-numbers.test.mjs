import { EntityKind } from '../dist/game/entities/kinds.js';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { formerImage } from './adapters/pose-pictures.mjs';
import { RECORDED_GUARD_SLOTS } from './adapters/recorded-selectors.mjs';
import { recordedHurt } from './adapters/recorded-hurt.mjs';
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

// The table the adapter's numbers stand for, digested on de5dd57 (before poses were objects) from
// the sheets in their order, with each pose's recorded geometry. The round trips below prove the
// adapter consistent with itself; this proves it is the numbering the game had.
const NUMBER_TABLE = '454993039a4b94c0905c7faec3016e53103d5ebb228957d808cb003403a95ef9';

test('the adapter numbers every pose as the game did on de5dd57', () => {
  const rows = Array.from({ length: POSE_COUNT }, (_, number) => {
    const { kind, name } = poseOfNumber(number);
    const sheet = actorPoses[kind];
    const { anchor, hurt, drawn } = recordedHurt(sheet, name, sheet.poses[name]);

    return {
      number,
      kind,
      name,
      local: sheet.frames[name],
      image: formerImage(sheet, name),
      anchor,
      hurt,
      drawn,
    };
  });

  assert.equal(createHash('sha256').update(JSON.stringify(rows)).digest('hex'), NUMBER_TABLE);
});

test("the guard slots are the player's GuardBent and Ready numbers", () => {
  const { frames } = actorPoses[EntityKind.Player];

  assert.equal(RECORDED_GUARD_SLOTS.guardDuck, frames.GuardBent);
  assert.equal(RECORDED_GUARD_SLOTS.guardReady, frames.Ready);
});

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
