import { EntityKind } from '../dist/game/entities/kinds.js';
import { recordedPose, recordedPoseEntries } from './adapters/recorded/pose-stand-ins.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { formerImage, recordedFileName } from './adapters/recorded/pose-pictures.mjs';
import { RECORDED_GUARD_SLOTS } from './adapters/recorded/recorded-selectors.mjs';
import { recordedHurt } from './adapters/recorded/recorded-hurt.mjs';
import test from 'node:test';
import { actorPoses } from '../dist/game/actors/sheets.js';
import {
  FIRST_ABSOLUTE_SELECTOR,
  localNumber,
  numberOfPose,
  POSE_COUNT,
  poseOfNumber,
  poseOfSelector,
  selectorOfPose,
  UNINITIALIZED_NUMBER,
} from './adapters/recorded/pose-numbers.mjs';
import { kindNumber } from './adapters/recorded/kind-numbers.mjs';
import { RECORDED_POSE_ORDER, recordedPoseName } from './adapters/recorded/pose-order.mjs';
import { poseSheet } from '../dist/game/actors/shared/pose-sheet.js';

// The poses the recordings number: the game's, but its stand-ins, and the removed ones.
const RECORDED_COUNT = Object.entries(actorPoses).reduce(
  (count, [kind, sheet]) => count + recordedPoseEntries(kind, sheet).length,
  0,
);

// The table the adapter's numbers stand for, digested on de5dd57 (before poses were objects) from
// the sheets in their order, with each pose's recorded geometry. The round trips below prove the
// adapter consistent with itself; this proves it is the numbering the game had.
const NUMBER_TABLE = '454993039a4b94c0905c7faec3016e53103d5ebb228957d808cb003403a95ef9';

test('the adapter numbers every pose as the game did on de5dd57', () => {
  const rows = Array.from({ length: POSE_COUNT }, (_, number) => {
    const { kind, name } = poseOfNumber(number);
    const sheet = actorPoses[kind];
    const { anchor, hurt, drawn } = recordedHurt(sheet, name, recordedPose({ kind, name }));

    return {
      number,
      kind: kindNumber(kind),
      name: recordedPoseName(kind, name),
      local: localNumber(kind, name),
      image: recordedFileName(formerImage(sheet, name)),
      anchor,
      hurt,
      drawn,
    };
  });

  assert.equal(createHash('sha256').update(JSON.stringify(rows)).digest('hex'), NUMBER_TABLE);
});

test("the guard slots are the player's GuardBent and Ready numbers", () => {
  assert.equal(RECORDED_GUARD_SLOTS.guardDuck, localNumber(EntityKind.Player, 'GuardBent'));
  assert.equal(RECORDED_GUARD_SLOTS.guardReady, localNumber(EntityKind.Player, 'Ready'));
});

test('every global image number round-trips through its pose, and 255 is no pose', () => {
  assert.equal(POSE_COUNT, RECORDED_COUNT);

  for (let number = 0; number < POSE_COUNT; number++) {
    assert.equal(numberOfPose(poseOfNumber(number)), number);
  }

  assert.equal(poseOfNumber(UNINITIALIZED_NUMBER), undefined);
  assert.throws(() => poseOfNumber(POSE_COUNT), /No pose numbered/);
});

test('the order is the one the game builds: sheets follow each other by kind', () => {
  let next = 0;

  for (const [kind, names] of Object.entries(RECORDED_POSE_ORDER)) {
    assert.equal(numberOfPose({ kind, name: names[0] }), next);
    next += names.length;
  }

  assert.equal(next, RECORDED_COUNT);
});

test('every pose of a sheet round-trips through the selector an entity of that kind keeps', () => {
  for (const [kind, names] of Object.entries(RECORDED_POSE_ORDER)) {
    for (const [local, name] of names.entries()) {
      assert.equal(selectorOfPose(kind, { kind, name }), local);
      assert.deepEqual(poseOfSelector(kind, local), { kind, name });
    }
  }
});

test('a drawing borrowed from another sheet round-trips through the absolute selectors', () => {
  assert.equal(
    FIRST_ABSOLUTE_SELECTOR -
      numberOfPose({ kind: EntityKind.Mafioso, name: 'FightCloudLimbLeft' }),
    44,
  );

  for (const [kind, names] of Object.entries(RECORDED_POSE_ORDER)) {
    for (const name of names) {
      const pose = { kind, name };
      const selector = selectorOfPose(-1, pose);

      if (selector < FIRST_ABSOLUTE_SELECTOR) {
        continue;
      }

      assert.deepEqual(poseOfSelector(0, selector), pose);
      assert.equal(selectorOfPose(-1, pose), selector);
    }
  }
});

test('the recorded order names exactly the recorded poses of every shipped sheet', () => {
  // Sheets the game has gained since are not in the recordings; every recorded sheet is still there.
  assert.deepEqual(
    Object.keys(RECORDED_POSE_ORDER).filter((kind) => !(kind in actorPoses)),
    [],
  );

  for (const [kind, sheet] of Object.entries(actorPoses).filter(
    ([kind]) => kind in RECORDED_POSE_ORDER,
  )) {
    assert.deepEqual(
      [...RECORDED_POSE_ORDER[kind]].sort(),
      recordedPoseEntries(kind, sheet)
        .map(([name]) => name)
        .sort(),
      `kind ${kind}`,
    );
  }
});

test('a sheet states no order: the same poses declared in another order are the same sheet', () => {
  const declared = {
    WalkWide: { anchor: 40, hurt: { near: 4, far: 20, floor: 0, ceiling: 60 } },
    Ready: { anchor: 44, hurt: { near: 6, far: 30, floor: 0, ceiling: 60 }, bearing: 8 },
    Crouch: { anchor: 40, hurt: { near: 2, far: 18, floor: 0, ceiling: 30 } },
  };
  const reversed = Object.fromEntries(Object.entries(declared).reverse());
  const sorted = Object.fromEntries(
    Object.entries(declared).sort(([a], [b]) => a.localeCompare(b)),
  );
  const asRecords = (poses) => {
    const { poses: records } = poseSheet('player', poses, {}, {});

    return Object.fromEntries(Object.entries(records).sort(([a], [b]) => a.localeCompare(b)));
  };

  assert.deepEqual(asRecords(reversed), asRecords(declared));
  assert.deepEqual(asRecords(sorted), asRecords(declared));
});
