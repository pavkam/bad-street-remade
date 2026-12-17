import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { actorPoses, sharedSheets } from '../dist/actors/families.js';
import { UNINITIALIZED_POSE_GEOMETRY } from '../dist/actors/geometry.js';
import { capturePoseNumbering } from './pins/pose-tables/pose-tables-capture.mjs';

// The poses of the game, by name and in the game's own units: the picture each shows, where it stands,
// the box it is hit by and the extent it draws. Recorded on 3664307f, where the tables of the recordings
// (actor-poses.json, the number table of pose-numbers, the assembled sheets and the poses of
// game-definitions) still held: those four are rebuilt exactly from these two fixtures, so nothing they
// held is lost. A pose or a sheet the game has gained since is not here and may exist; a pinned one
// that changes, is renamed or is lost fails.
const fixture = (name) =>
  JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8'));
const pinned = fixture('pose-tables');
// Parts only the thrown things played. The bomb and the heart name their own poses now; what flies
// straight still shows its sheet's `thrownFirst`.
const REMOVED_ROLES = ['thrownSecond', 'fuseBlast'];
const NAMES_ITS_OWN_POSES = ['bomb', 'flying-heart'];
const isGone = (kind, role) =>
  REMOVED_ROLES.includes(role) || (role === 'thrownFirst' && NAMES_ITS_OWN_POSES.includes(kind));
const asData = (value) => JSON.parse(JSON.stringify(value));
// The pins were taken with the original's pictures (artScale 1); the shipped pictures now have twice
// their pixels across and down (artScale 2) and every other part of a pose is unchanged.
const SHIPPED_ART_SCALE = 2;
const atShippedScale = (pose) => ({ ...pose, artScale: SHIPPED_ART_SCALE });

for (const [kind, sheet] of Object.entries(pinned.sheets)) {
  test(`the poses of the ${kind} sheet are as pinned`, () => {
    const actual = asData(actorPoses[kind]);

    assert.equal(actual.folder, sheet.folder);
    assert.deepEqual(
      actual.reactions,
      Object.fromEntries(
        Object.entries(sheet.reactions)
          .filter(([role]) => !isGone(kind, role))
          .map(([role, pose]) => [
            role,
            pose && typeof pose === 'object' && 'artScale' in pose ? atShippedScale(pose) : pose,
          ]),
      ),
    );

    for (const [name, pose] of Object.entries(sheet.poses)) {
      assert.deepEqual(actual.poses[name], atShippedScale(pose), name);
    }
  });
}

test('the drawings shared between families are as pinned', () => {
  for (const [name, sheet] of Object.entries(pinned.shared)) {
    const actual = asData(sharedSheets[name]);

    assert.equal(actual.folder, sheet.folder, name);

    for (const [pose, expected] of Object.entries(sheet.poses)) {
      assert.deepEqual(actual.poses[pose], atShippedScale(expected), `${name}.${pose}`);
    }
  }
});

test('the geometry of a pose not yet drawn is as pinned', () => {
  assert.deepEqual(asData(UNINITIALIZED_POSE_GEOMETRY), pinned.uninitialized);
});

test('the numbers the recordings hold for the poses are as pinned', () => {
  // Each global image number: its kind, its pose, the name and the place in its sheet and the picture
  // file the recordings gave it; the five blanks and the hurt boxes the game does not read are stated.
  assert.deepEqual(asData(capturePoseNumbering()), fixture('pose-numbering'));
});
