import { recordedName } from './adapters/recorded/names.mjs';
import assert from 'node:assert/strict';
import { SHIPPED_HITS } from './adapters/shipped-hits.mjs';
import { createHash } from 'node:crypto';
import { UnitKind } from './adapters/recorded/kinds.mjs';
import test from 'node:test';
import { unitPoses } from '../dist/units/families.js';
import { reachesInHeight } from '../dist/playfield/combat.js';

// A hit's vertical reach is measured from the attacker's ground and compared with the target's hurt
// body. Heights are a byte, so a body or a reach near the top of the picture wraps: a hit at the top
// edge reaches a target whose body wraps to the bottom edge. This pins that behaviour as it is today
// with one hash over every hit, every ground of attacker and target around both wrap points, and the
// hurt bodies of three drawings. Change it only with a reason stated in the commit.
const GROUNDS = [0, 1, 9, 10, 20, 40, 78, 100, 177, 200, 227, 236, 250, 255];

function outcomes(bodies) {
  const results = [];

  // In the order the game's table of hits had, which the digest was taken in.
  for (const [name, reach] of Object.entries(SHIPPED_HITS)) {
    for (const body of bodies) {
      for (const attackerGround of GROUNDS) {
        const attacker = { groundRow: attackerGround };

        for (const targetGround of GROUNDS) {
          const target = { pose: body, groundRow: targetGround };

          results.push([
            recordedName(name),
            attackerGround,
            targetGround,
            reachesInHeight(attacker, target, reach),
          ]);
        }
      }
    }
  }

  return results;
}

test('vertical hit reach near the top and bottom of the picture, as it is today', () => {
  const player = unitPoses[UnitKind.Player].poses;
  const bodies = [
    player.FightingStance,
    player.GrabLeanBack,
    unitPoses[UnitKind.Thug].poses.WalkLongStride,
  ];
  const results = outcomes(bodies);
  const hash = createHash('sha256').update(JSON.stringify(results)).digest('hex');

  const acrossTheEdge = results.filter(
    ([, attacker, target, hit]) =>
      hit && ((attacker < 60 && target > 200) || (attacker > 200 && target < 60)),
  );

  assert.ok(
    acrossTheEdge.length > 0,
    'a hit at one edge of the picture reaches a body at the other',
  );
  assert.ok(results.some(([, , , hit]) => !hit));
  assert.equal(hash, 'ed5dd41afd17265599552c3a3d54af616a9010373b1d969e3c77765f1ce06d2e');
});
