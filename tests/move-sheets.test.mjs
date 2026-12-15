import assert from 'node:assert/strict';
import test from 'node:test';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { poseOf } from '../dist/game/actors/pose-ref.js';
import { SHIPPED_SHEETS } from '../dist/game/actors/sheets.js';
import { ASSET_VARIANTS } from '../dist/game/entities/artwork-rules.js';

// Several kinds play one move table (both scalpers, the thrown objects, every fighter's stride), each
// on its own sheet. A step that names a pose object shows that sheet's pose, so it is right only for
// the one kind that owns the sheet; a table played by more kinds must name parts (reaction roles),
// which each kind resolves on its own sheet. poseOf refuses a pose of another sheet except the
// mafioso's curled poses, which every sheet borrows deliberately; this lists, for every move table,
// the kinds that play it and resolves every step for each.
const K = EntityKind;
const PLAYED_BY = {
  'player/moves': [K.Player],
  'mafioso/moves': [K.Mafioso],
  'mafioso/blade-moves': [K.MafiosoBlade],
  'basket-baller/moves': [K.BasketBaller],
  'basket-baller/ball-moves': [K.Basketball],
  'granny/moves': [K.Granny],
  // The arms' swing is played by the arms' own entity.
  'gorilla/moves': { swingArms: [K.GorillaAttack], '*': [K.Gorilla] },
  'gorilla/attack-moves': [K.GorillaAttack],
  'bulldog/moves': [K.Bulldog],
  'karate/moves': [K.KarateGuy],
  'karate/hands-moves': [K.KarateHands],
  'fatty/moves': [K.Fatty],
  'motorcyclist/moves': [K.Motorcyclist],
  'scalper/moves': [K.Scalper, K.InvisibleScalper],
  'props/speech-bubble-moves': [K.SpeechBubble],
  // The thrown objects play different tables of one module.
  'props/thrown-object-moves': {
    // A thrown object's death is the bomb's fuse and blast, whichever object it is.
    bombFuse: [K.Bomb, K.GrannyPurse, K.FlyingHeart, K.InvisibleProjectile],
    bonusBounce: [K.GrannyPurse, K.FlyingHeart, K.InvisibleProjectile, K.Bomb],
    collectableApproach: [K.FlyingHeart],
    travelingImpact: [K.InvisibleProjectile],
    finishTravelingImpact: [K.InvisibleProjectile],
  },
};
// The shared reactions and walks name parts and are played by every fighter.
const SHARED = ['combat-moves', 'movement-moves', 'effect-moves', 'recovery-moves'];

function stepsOf(value, found = []) {
  if (ASSET_VARIANTS.includes(value)) {
    return found;
  }

  if (Array.isArray(value)) {
    value.forEach((item) => stepsOf(item, found));
  } else if (value !== null && typeof value === 'object') {
    if ('pose' in value && 'duration' in value) {
      found.push(value);
    } else {
      Object.values(value).forEach((item) => stepsOf(item, found));
    }
  }

  return found;
}

for (const [module, played] of Object.entries(PLAYED_BY)) {
  test(`every step of ${module} shows a pose of the sheet of each kind that plays it`, async () => {
    const { moves } = await import(`../dist/game/actors/${module}.js`);
    const rest = Object.keys(moves).filter((key) => !(key in played));
    const tables = Array.isArray(played)
      ? { all: played }
      : { ...played, ...Object.fromEntries(rest.map((key) => [key, played['*'] ?? []])) };

    assert.ok(stepsOf(moves).length > 0);

    for (const [table, kinds] of Object.entries(tables)) {
      for (const kind of kinds) {
        for (const { pose } of stepsOf(table === 'all' ? moves : moves[table])) {
          assert.doesNotThrow(
            () => poseOf(pose, kind, SHIPPED_SHEETS),
            `${module} ${table} on kind ${kind}`,
          );
        }
      }
    }
  });
}

test("the shared reactions name parts for fighters; a pose object is the player's own or a curled one", async () => {
  for (const name of SHARED) {
    const exports = await import(`../dist/game/actors/shared/${name}.js`);

    for (const tables of Object.values(exports).filter((value) => typeof value === 'object')) {
      for (const { pose } of stepsOf(tables)) {
        if (typeof pose !== 'string') {
          const ownerOrCurled = [K.Player, K.Mafioso, K.Motorcyclist].some((kind) => {
            try {
              poseOf(pose, kind, SHIPPED_SHEETS);

              return true;
            } catch {
              return false;
            }
          });

          assert.ok(ownerOrCurled, `${name}: ${pose.image}`);
        }
      }
    }
  }
});
