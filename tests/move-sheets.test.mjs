import assert from 'node:assert/strict';
import test from 'node:test';
import { ActorKind } from '../dist/game/actors/kinds.js';
import { poseOf } from '../dist/game/actors/pose-ref.js';
import { SHIPPED_SHEETS } from '../dist/game/actors/sheets.js';

// Several kinds play one of the shared moves, each on its own sheet. A step that names a pose object
// shows that sheet's pose, so it is right only for the one kind that owns the sheet; a move that more
// kinds play must name parts (reaction roles), which each kind resolves on its own sheet. poseOf
// refuses a pose of another sheet except the fight cloud poses, which every sheet borrows deliberately.
const K = ActorKind;
// The shared reactions and walks name parts and are played by every fighter.
const SHARED = ['combat-moves', 'movement-moves', 'effect-moves', 'recovery-moves'];

function stepsOf(value, found = []) {
  if (Array.isArray(value)) {
    value.forEach((item) => stepsOf(item, found));
  } else if (value !== null && typeof value === 'object') {
    if ('pose' in value && 'hold' in value) {
      found.push(value);
    } else {
      Object.values(value).forEach((item) => stepsOf(item, found));
    }
  }

  return found;
}

test("the shared reactions name parts for fighters; a pose object is the player's own or a fight cloud one", async () => {
  for (const name of SHARED) {
    const exports = await import(`../dist/game/actors/shared/${name}.js`);

    for (const tables of Object.values(exports).filter((value) => typeof value === 'object')) {
      for (const { pose } of stepsOf(tables)) {
        if (typeof pose !== 'string') {
          const ownerOrFightCloud = [K.Player, K.Mafioso, K.Motorcyclist].some((kind) => {
            try {
              poseOf(pose, kind, SHIPPED_SHEETS);

              return true;
            } catch {
              return false;
            }
          });

          assert.ok(ownerOrFightCloud, `${name}: ${pose.image}`);
        }
      }
    }
  }
});
