import assert from 'node:assert/strict';
import { RECORDED_SPRITE_POSES } from './adapters/recorded/pose-numbers.mjs';
import { EntityKind } from '../dist/game/entities/kinds.js';
import test from 'node:test';
import { actorPoses } from '../dist/game/actors/sheets.js';
import { GameComponents } from '../dist/game/components.js';
import { projectedFromPixels } from './adapters/recorded/projected.mjs';
import { inRecordedUnits } from './adapters/recorded/recorded-hurt.mjs';

// The game's hit tests, run on the real geometry, against the original's byte arithmetic written out
// here in screen pixels (a margin of 64, every sum wrapped at 256). The whole domain is proved by
// tools/proofs/hit-extents.mjs; this runs every hit, both facings, three attacker drawings, every
// third hurt body and positions around both wrap points.
const BYTE = 255;
const asByte = (units) => (units / 2) & BYTE;

function byteExtent(x, mirrored, anchor, near, far) {
  let origin = (x + 64) & BYTE;

  if (mirrored) {
    origin = (origin + anchor) & BYTE;

    return [(origin - far) & BYTE, (origin - near) & BYTE];
  }

  return [(origin + near) & BYTE, (origin + far) & BYTE];
}

function overlapsAsRecorded(attacker, target, reach) {
  const [low, high] = byteExtent(
    attacker.x,
    attacker.mirrored,
    attacker.pose.anchor,
    asByte(reach.near),
    asByte(reach.far),
  );
  const { hurt } = target.pose;
  const [hurtLow, hurtHigh] = byteExtent(
    target.x,
    target.mirrored,
    target.pose.anchor,
    hurt.near,
    hurt.far,
  );
  const edge = target.x < attacker.x ? hurtHigh : hurtLow;

  return edge >= low && edge < high;
}

test('the hit test in world units agrees with the original byte arithmetic', () => {
  const game = new GameComponents(() => 0);
  const [attacker, target] = game.entities.items;
  const player = actorPoses[EntityKind.Player].poses;
  const attackerPoses = [
    actorPoses[EntityKind.Mafioso].poses.WalkWide,
    player.Ready,
    player.StrikeRecoil,
  ];
  const allBodies = RECORDED_SPRITE_POSES;
  const bodies = allBodies.filter((_, index) => index % 3 === 0);
  const positions = [
    ...[0, 1, 2, 62, 63, 64, 65, 66, 126, 127, 128, 190, 191, 192, 193, 194, 253, 254, 255],
  ];
  let cases = 0;

  for (const reach of Object.values(game.actorContext.interactions)) {
    for (const mirrored of [false, true]) {
      for (const pose of attackerPoses) {
        const recordedAttacker = inRecordedUnits(pose);

        attacker.seen.pose = pose;
        attacker.seen.facing = Number(mirrored);

        for (const body of bodies) {
          for (const bodyMirrored of [false, true]) {
            const recordedBody = inRecordedUnits(body);

            target.seen.pose = body;
            target.seen.facing = Number(bodyMirrored);

            for (const ax of positions) {
              attacker.seen.projectedX = projectedFromPixels(ax);

              for (let tx = 0; tx < 256; tx++) {
                target.seen.projectedX = projectedFromPixels(tx);
                const expected = overlapsAsRecorded(
                  { x: ax, mirrored, pose: recordedAttacker },
                  { x: tx, mirrored: bodyMirrored, pose: recordedBody },
                  reach,
                );

                cases++;

                if (
                  game.geometry.overlapsEntityInteractionHorizontally(
                    game.entities.slot(0),
                    game.entities.slot(1),
                    reach,
                  ) !== expected
                ) {
                  assert.fail(`ax ${String(ax)} tx ${String(tx)} mirrored ${String(mirrored)}`);
                }
              }
            }
          }
        }
      }
    }
  }

  assert.ok(cases > 5_000_000);
});
