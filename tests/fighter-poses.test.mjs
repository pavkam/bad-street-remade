import assert from 'node:assert/strict';
import test from 'node:test';
import { poseSheet } from '../dist/game/actors/shared/pose-sheet.js';
import { readPictureFolder } from '../tools/picture-folder.mjs';

const pictures = await readPictureFolder('examples/stomper/pictures');
const body = { anchor: 20, hurt: { near: 8, far: 30, floor: 24, ceiling: 80 } };
const poses = { Stand: body, Walk: body, Hurt: body, Down: body };
const fighter = { stand: 'Stand', hurt: 'Hurt', fallen: 'Down' };

test('a fighter states three poses and the reaction roles it does not state follow', () => {
  const { poses: own, reactions } = poseSheet('stomper', poses, { walkSecond: 'Walk' }, pictures, {
    fighter,
  });

  assert.deepEqual(
    Object.fromEntries(Object.entries(reactions).map(([role, pose]) => [role, pose])),
    {
      stance: own.Stand,
      walkSecond: own.Walk,
      walkThird: own.Stand,
      recoil: own.Hurt,
      reel: own.Hurt,
      head: own.Hurt,
      flinch: own.Hurt,
      grounded: own.Down,
    },
  );
});

test('a sheet that states no fighter has only the roles it states', () => {
  const { reactions } = poseSheet('stomper', poses, { stance: 'Stand' }, pictures);

  assert.deepEqual(Object.keys(reactions), ['stance']);
});

test('a pose named for a role that the sheet does not have is an error naming it', () => {
  assert.throws(
    () => poseSheet('stomper', poses, {}, pictures, { fighter: { ...fighter, hurt: 'Hit' } }),
    /The recoil of stomper is Hit, which is not one of its poses/,
  );
});
